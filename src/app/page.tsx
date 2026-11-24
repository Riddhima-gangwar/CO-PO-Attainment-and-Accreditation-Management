import { redirect } from 'next/navigation';

export default function Home() {
  // Direct entry routes to the main dashboard portal
  redirect('/dashboard');
}
