const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const Module = require('node:module');
const ts = require('typescript');
const react = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
// Run from the project root. All database writes use a disposable SQLite
// copy of the Prisma schema. The HTTP session cookie is simulated.
const os = require('node:os');
const { execFileSync } = require('node:child_process');
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'outcome360-admin-test-'));
const root = path.join(process.cwd(), 'src');
const schemaPath = path.join(scratch, 'schema.prisma');
const datasourceUrl = 'file:' + path.join(scratch, 'test.db');
const schema = fs.readFileSync('prisma/schema.prisma', 'utf8')
  .replace('provider = "postgresql"', 'provider = "sqlite"')
  .replace('provider = "prisma-client-js"', 'provider = "prisma-client-js"\n  output = "./client"');
fs.writeFileSync(schemaPath, schema);
fs.symlinkSync(path.resolve('node_modules'), path.join(scratch, 'node_modules'), 'junction');
process.on('exit', () => fs.rmSync(scratch, { recursive: true, force: true }));
const prismaCli = require.resolve('prisma/build/index.js');
for (const command of [['generate'], ['db','push','--skip-generate']]) {
  execFileSync(process.execPath, [prismaCli, ...command, '--schema', schemaPath], {
    env: { ...process.env, DATABASE_URL: datasourceUrl }, stdio: 'pipe',
  });
}
const client = require(path.join(scratch, 'client'));
const db = new client.PrismaClient({ datasourceUrl });
let actor;
let cookie;
const load = Module._load;
Module._load = function(id, parent, main) {
  if (id === '@prisma/client') return client;
  if (id === '@/lib/prisma') return db;
  if (id === '@/lib/auth/session') return {getCurrentSession: async()=>actor, createSessionToken: async p=>JSON.stringify(p),setSessionCookie:async t=>{cookie=t}};
  if (id === 'next/navigation') return {...load.apply(this, arguments), useRouter:()=>({refresh(){}})};
  if (id.startsWith('@/')) return load.call(this,root+id.slice(1),parent,main);
  return load.apply(this,arguments);
};
for(const ext of ['.ts','.tsx']) require.extensions[ext]=(mod,file)=>mod._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,file);
const users = require(root+'/app/api/admin/users/route.ts');
const depts = require(root+'/app/api/departments/route.ts');
const inst = require(root+'/app/api/institutions/route.ts');
const login = require(root+'/app/api/auth/login/route.ts');
const sections = require(root+'/app/(dashboard)/admin/sections.tsx');
const auditPage = require(root+'/app/(dashboard)/admin/audit-logs/page.tsx').default;
const overview = require(root+'/app/(dashboard)/admin/overview/page.tsx').default;
const req=(method,b)=>new Request('http://localhost/test',{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});
async function call(fn,method,body,status=200) {
  const res=await fn(req(method,body));const data=await res.json();
  assert.equal(res.status,status,data.error);return data;
}
async function main(){
  const institution=await db.institution.create({data:{name:'Test University',code:'TU',contactEmail:'admin@example.test'}});
  const admin=await db.user.create({data:{fullName:'Admin',email:'admin@example.test',passwordHash:'fixture',institutionId:institution.id,role:'SUPER_ADMIN'}});
  actor={userId:admin.id,institutionId:institution.id,role:admin.role};
  const dept=(await call(depts.POST,'POST',{name:'  engineering and AI  ',code:'ENG'},201)).department;
  assert.equal(dept.name,'Engineering and AI');
  const second=(await call(depts.POST,'POST',{name:'Science',code:'SCI'},201)).department;
  await call(inst.PUT,'PUT',{name:'Test University Updated'});
  await call(depts.PUT,'PUT',{id:second.id,name:'Sciences'});
  const member={fullName:'Test Faculty',email:'faculty@example.test',departmentId:dept.id,role:'FACULTY'};
  await call(users.POST,'POST',member,400);
  member.password='Permanent-test-123';
  const result=await call(users.POST,'POST',member,201);
  assert.equal(result.user.status,'ACTIVE');
  assert.ok(!JSON.stringify(result).includes(member.password));
  assert.equal(await db.passwordResetToken.count(),0);
  await call(users.POST,'POST',member,409);
  for (const [action, subject] of [['CREATE_USER','Test Faculty'], ['CREATE_DEPARTMENT','Engineering and AI (ENG)']]) {
    const html=renderToStaticMarkup(await auditPage({searchParams:Promise.resolve({action})}));
    assert.ok(html.slice(html.indexOf('<article')).includes(subject));
  }
  const userId=result.user.id;
  const sign=(password,newPassword,status=200)=>call(login.POST,'POST',{email:member.email,password,newPassword},status);
  await sign('incorrect',undefined,401);
  assert.equal((await sign(member.password)).user.role,'FACULTY');
  assert.ok(cookie);
  await call(users.PATCH,'PATCH',{userId,departmentId:second.id});
  await call(depts.PUT,'PUT',{id:second.id,hodId:userId});
  const extraHead = await db.user.create({data:{departmentId:second.id,institutionId:institution.id,
    fullName:'Second Head',email:'second-head@example.test',passwordHash:'fixture',role:'HOD'}});
  const before = await db.user.findUniqueOrThrow({where:{id:userId}});
  const keepHead = () => call(depts.PUT,'PUT',{id:second.id,hodId:userId});
  assert.ok((await keepHead()).message.includes('sole HOD'));
  const demoted = await db.user.findUniqueOrThrow({where:{id:extraHead.id}});
  assert.equal(demoted.role,'FACULTY');
  assert.equal(demoted.tokenVersion,1);
  assert.equal((await db.user.findUniqueOrThrow({where:{id:userId}})).tokenVersion,before.tokenVersion);
  const transaction = db.$transaction.bind(db);
  let attempts = 0;
  db.$transaction = async (...args) => {
    if (++attempts === 1) throw new client.Prisma.PrismaClientKnownRequestError('Closed transaction', { code: 'P2028', clientVersion: 'test' });
    return transaction(...args);
  };
  try {
    const response = await depts.PUT(new Request('http://localhost/api/departments', {
      method: 'PUT', body: JSON.stringify({id:second.id,hodId:userId}),
    }));
    assert.equal(response.status,200);
    assert.equal(attempts,2);
  } finally { db.$transaction = transaction; }
  const audits = await db.auditLog.count();
  assert.ok((await keepHead()).message.includes('already'));
  assert.equal(await db.auditLog.count(),audits);
  await call(depts.PUT,'PUT',{id:second.id,hodId:extraHead.id});
  await keepHead();
  await call(depts.PUT,'PUT',{id:dept.id,hodId:userId},400);
  await call(depts.PUT,'PUT',{id:second.id,hodId:''},400);
  await call(depts.PUT,'PUT',{id:second.id,status:'INACTIVE'},409);
  await call(depts.POST,'POST',{name:'Duplicate',code:'SCI'},409);
  await call(depts.PUT,'PUT',{id:dept.id,status:'INACTIVE'});
  await call(depts.PUT,'PUT',{id:dept.id,status:'ACTIVE'});
  await call(users.PATCH,'PATCH',{userId,action:'review',reviewedRole:'FACULTY'},409);
  await call(users.PATCH,'PATCH',{userId,action:'review',reviewedRole:'HOD',reviewedDepartment:second.id});
  await call(users.PATCH,'PATCH',{userId,action:'revoke'});
  await call(users.PATCH,'PATCH',{userId,status:'INACTIVE'});
  await sign('Permanent-test-123',undefined,403);
  const cancelled=await call(users.POST,'POST',{...member,email:'cancel@example.test'},201);
  await call(users.PATCH,'PATCH',{userId:cancelled.user.id,status:'INACTIVE'});
  await call(login.POST,'POST',{email:'cancel@example.test',password:member.password},403);
  const auditor=await db.user.create({data:{fullName:'Test Auditor',email:'auditor@example.test',passwordHash:'fixture',institutionId:institution.id,role:'AUDITOR'}});
  await call(users.PATCH,'PATCH',{userId:auditor.id,action:'revoke'});
  assert.equal((await db.user.findUniqueOrThrow({where:{id:auditor.id}})).tokenVersion,1);
  await call(users.PATCH,'PATCH',{userId:admin.id,action:'revoke'},403);
  await call(users.PATCH,'PATCH',{userId,action:'review'},409);
  await call(inst.PUT,'PUT',{website:'invalid'},400);
  const program=await db.program.create({data:{name:'Test Program',code:'TP',departmentId:dept.id}});
  const course=await db.course.create({data:{programId:program.id,name:'Test Course',code:'TC',semester:1,credits:4}});
  const offering=await db.courseOffering.create({data:{courseId:course.id,academicYear:'2026-27',semester:1,section:'A'}});
  await db.attainmentRun.create({data:{courseOfferingId:offering.id,academicYear:'2026-27',resultsPayload:'{}',overallScore:2.5,status:'LOCKED'}});
  const academic=async year=>renderToStaticMarkup(await sections.AdminSection({section:'academics',year,departmentId:dept.id}));
  assert.ok((await academic('2026-27')).includes('CO score 2.50'));
  assert.ok(!(await academic('2025-26')).includes('CO score 2.50'));
  const targetHistory=renderToStaticMarkup(await auditPage({searchParams:Promise.resolve({target:auditor.id})}));
  assert.ok(targetHistory.includes('REVOKE SESSIONS') && !targetHistory.includes('ACCEPT STAFF INVITATION'));
  actor.role='INSTITUTION_ADMIN';
  await call(users.PATCH,'PATCH',{userId:auditor.id,action:'revoke'},403);
  for(const section of ['dashboard','staff','departments','institution','reviews','security','academics','health']) {
    const html=renderToStaticMarkup(await sections.AdminSection({section}));
    assert.ok(html.includes('<h1')); console.log('Rendered '+section);
  }
  assert.ok(renderToStaticMarkup(await overview()).includes('Test University Updated'));
  assert.ok(renderToStaticMarkup(await auditPage({searchParams:Promise.resolve({action:'ACCESS_REVIEW'})})).includes('ACCESS REVIEW'));
  const logs=await db.auditLog.findMany();
  assert.ok(logs.some(e=>e.action==='CREATE_USER'));
  assert.ok(!JSON.stringify(logs).includes(member.password));
  const pending=await db.user.create({data:{institutionId:institution.id,departmentId:dept.id,role:'FACULTY',email:'pending@example.test',fullName:'Pending',status:'PENDING_INVITE',passwordHash:'fixture'}});
  await call(users.PATCH,'PATCH',{userId:pending.id,status:'ACTIVE'},400);
  await call(users.PATCH,'PATCH',{userId:pending.id,status:'ACTIVE',newPassword:member.password});
  await call(login.POST,'POST',{email:pending.email,password:member.password});
  const foreign=await db.institution.create({data:{name:'Other University',code:'OTHER',contactEmail:'other@example.test'}});
  actor.institutionId=foreign.id;
  await call(users.PATCH,'PATCH',{userId:pending.id,action:'revoke'},404);
  actor.institutionId=institution.id;
  actor.role='FACULTY';await call(users.POST,'POST',member,403);
  console.log('All ten admin sections and direct staff creation checks passed.');
}
main().catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>db.$disconnect());
