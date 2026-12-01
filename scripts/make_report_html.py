import re

with open("WEEK_9_PROJECT_REPORT.md", "r", encoding="utf-8") as f:
    md_content = f.read()

html_template = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Outcome360 - Week 9 Project Report</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap');
  
  body {{
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    color: #0f172a;
    line-height: 1.6;
    margin: 0;
    padding: 40px;
    background-color: #f8fafc;
  }}
  
  .document-container {{
    max-width: 900px;
    margin: 0 auto;
    background: #ffffff;
    padding: 60px 70px;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.06);
    border-radius: 8px;
    border: 1px solid #e2e8f0;
  }}

  h1 {{
    color: #1e3a8a;
    font-size: 26px;
    font-weight: 800;
    margin-top: 0;
    margin-bottom: 6px;
    letter-spacing: -0.5px;
    border-bottom: 2px solid #1e3a8a;
    padding-bottom: 8px;
  }}

  .subtitle {{
    font-size: 14px;
    font-weight: 600;
    color: #475569;
    margin-top: 0;
    margin-bottom: 28px;
  }}

  h2 {{
    color: #1e3a8a;
    font-size: 18px;
    font-weight: 700;
    margin-top: 32px;
    margin-bottom: 12px;
    border-bottom: 1px solid #e2e8f0;
    padding-bottom: 6px;
  }}

  h3 {{
    color: #334155;
    font-size: 14px;
    font-weight: 700;
    margin-top: 20px;
    margin-bottom: 8px;
  }}

  p, li {{
    font-size: 13.5px;
    color: #1e293b;
  }}

  table {{
    width: 100%;
    border-collapse: collapse;
    margin: 16px 0 24px 0;
    font-size: 12.5px;
    background: #ffffff;
  }}

  th {{
    background-color: #1e3a8a;
    color: #ffffff;
    font-weight: 600;
    text-align: left;
    padding: 10px 12px;
    border: 1px solid #1e3a8a;
  }}

  td {{
    padding: 9px 12px;
    border: 1px solid #cbd5e1;
    vertical-align: top;
  }}

  tr:nth-child(even) td {{
    background-color: #f8fafc;
  }}

  code, pre {{
    font-family: 'JetBrains Mono', Consolas, monospace;
    font-size: 12px;
  }}

  pre {{
    background: #0f172a;
    color: #f8fafc;
    padding: 16px;
    border-radius: 6px;
    overflow-x: auto;
    line-height: 1.45;
    margin: 14px 0 20px 0;
    border-left: 4px solid #2563eb;
  }}

  .badge-working {{
    display: inline-block;
    background-color: #ecfdf5;
    color: #047857;
    font-weight: 700;
    padding: 2px 8px;
    border-radius: 4px;
    border: 1px solid #a7f3d0;
  }}

  .badge-pass {{
    display: inline-block;
    background-color: #eff6ff;
    color: #1d4ed8;
    font-weight: 700;
    padding: 2px 8px;
    border-radius: 4px;
    border: 1px solid #bfdbfe;
  }}

  .print-btn {{
    position: fixed;
    top: 20px;
    right: 30px;
    background: #1e3a8a;
    color: #ffffff;
    border: none;
    padding: 10px 18px;
    border-radius: 6px;
    font-weight: 600;
    font-size: 13px;
    cursor: pointer;
    box-shadow: 0 4px 12px rgba(30, 58, 138, 0.3);
    display: flex;
    align-items: center;
    gap: 8px;
  }}

  .print-btn:hover {{
    background: #1d4ed8;
  }}

  @media print {{
    body {{
      padding: 0;
      background: #ffffff;
    }}
    .document-container {{
      box-shadow: none;
      border: none;
      padding: 0;
      max-width: 100%;
    }}
    .print-btn {{
      display: none;
    }}
    tr {{
      page-break-inside: avoid;
    }}
  }}
</style>
</head>
<body>

<button class="print-btn" onclick="window.print()">
  🖨️ Print / Save as PDF
</button>

<div class="document-container">
"""

# Simple Markdown to HTML parser for tables, headers, code blocks
import html

lines = md_content.split('\n')
in_table = False
table_html = []
in_code = False
code_lines = []

for line in lines:
    if line.startswith("```"):
        if in_code:
            in_code = False
            html_template += "<pre><code>" + html.escape("\n".join(code_lines)) + "</code></pre>\n"
            code_lines = []
        else:
            in_code = True
            code_lines = []
        continue
    
    if in_code:
        code_lines.append(line)
        continue

    if line.startswith("|") and line.endswith("|"):
        if not in_table:
            in_table = True
            table_html = ["<table>"]
        
        # Check if separator
        if ":---" in line or "---" in line and not any(c.isalnum() for c in line.replace("---", "").replace(":", "").replace("|", "")):
            continue
        
        parts = [p.strip() for p in line.split("|")[1:-1]]
        if len(table_html) == 1:
            # Header row
            table_html.append("<thead><tr>" + "".join(f"<th>{p}</th>" for p in parts) + "</tr></thead><tbody>")
        else:
            # Body row
            row_tds = []
            for p in parts:
                formatted = p.replace("<br>", "<br>")
                formatted = re.sub(r'\*\*(.*?)\*\*', r'<strong>\1</strong>', formatted)
                if formatted in ["Working", "Completed", "Yes", "Yes (Verified in Database)"]:
                    formatted = f'<span class="badge-working">{formatted}</span>'
                elif formatted == "PASS":
                    formatted = f'<span class="badge-pass">PASS</span>'
                row_tds.append(f"<td>{formatted}</td>")
            table_html.append("<tr>" + "".join(row_tds) + "</tr>")
        continue
    else:
        if in_table:
            in_table = False
            table_html.append("</tbody></table>")
            html_template += "\n".join(table_html) + "\n"
            table_html = []

    if line.startswith("# "):
        html_template += f"<h1>{line[2:]}</h1>\n<div class='subtitle'>Outcome360 – CO-PO Attainment & Accreditation Management System</div>\n"
    elif line.startswith("## "):
        html_template += f"<h2>{line[3:]}</h2>\n"
    elif line.startswith("### "):
        html_template += f"<h3>{line[4:]}</h3>\n"
    elif line.strip() == "---":
        html_template += "<hr style='border: 0; border-top: 1px solid #e2e8f0; margin: 24px 0;'>\n"
    elif line.strip():
        formatted_line = re.sub(r'\*\*(.*?)\*\*', r'<strong>\1</strong>', line)
        formatted_line = re.sub(r'\*(.*?)\*', r'<em>\1</em>', formatted_line)
        html_template += f"<p>{formatted_line}</p>\n"

if in_table:
    table_html.append("</tbody></table>")
    html_template += "\n".join(table_html) + "\n"

html_template += """
</div>
</body>
</html>
"""

with open("Outcome360_Week_9_Project_Report.html", "w", encoding="utf-8") as f:
    f.write(html_template)

print("SUCCESS: HTML document generated at Outcome360_Week_9_Project_Report.html")

