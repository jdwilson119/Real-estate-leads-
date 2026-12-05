"""Builds the Omni Tempus client guide (HTML) and renders it to PDF with Playwright.

Run:  python3 brochure/build_guide.py
Out:  brochure/client-guide.html and brochure/Omni-Tempus-Client-Guide.pdf
Edit the CONTACT values below before sending to clients.
"""
import math, pathlib, subprocess, textwrap

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent

CONTACT = {
    "email": "hello@your-domain.com",
    "phone": "+44 0000 000000",
    "whatsapp": "+44 0000 000000",
    "web": "your-domain.com",
}

SEAL = (ROOT / "assets/logo-mark.svg").read_text().strip()

def clock_bg(cls="clock-bg"):
    """Large faint clock face (Roman numerals) used as page decoration."""
    parts = ['<circle cx="500" cy="500" r="490" fill="none" stroke="var(--gold)" stroke-width="3" opacity=".5"/>',
             '<circle cx="500" cy="500" r="470" fill="none" stroke="var(--gold)" stroke-width="1" opacity=".25"/>',
             '<circle cx="500" cy="500" r="300" fill="none" stroke="var(--red)" stroke-width="1.5" opacity=".35"/>']
    for i in range(60):
        a = math.radians(i * 6); hour = i % 5 == 0
        r1, r2 = (425, 465) if hour else (445, 465)
        parts.append(f'<line x1="{500+r1*math.sin(a):.1f}" y1="{500-r1*math.cos(a):.1f}" x2="{500+r2*math.sin(a):.1f}" y2="{500-r2*math.cos(a):.1f}" '
                     f'stroke="var(--gold)" stroke-width="{5 if hour else 2}" stroke-linecap="round" opacity="{.8 if hour else .4}"/>')
    nums = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"]
    for i, n in enumerate(nums):
        a = math.radians(i * 30)
        parts.append(f'<text x="{500+370*math.sin(a):.1f}" y="{500-370*math.cos(a)+18:.1f}" text-anchor="middle" '
                     f'font-family="Cinzel, Georgia, serif" font-weight="700" font-size="52" fill="var(--gold)" opacity=".65">{n}</text>')
    # hands at ten past ten
    parts.append('<line x1="500" y1="500" x2="330" y2="400" stroke="var(--gold)" stroke-width="12" stroke-linecap="round" opacity=".55"/>')
    parts.append('<line x1="500" y1="500" x2="760" y2="350" stroke="var(--gold-soft)" stroke-width="7" stroke-linecap="round" opacity=".55"/>')
    parts.append('<line x1="500" y1="560" x2="500" y2="90" stroke="var(--red)" stroke-width="3" stroke-linecap="round" opacity=".8"/>')
    parts.append('<circle cx="500" cy="500" r="16" fill="var(--gold-soft)" opacity=".8"/>')
    return f'<svg class="{cls}" viewBox="0 0 1000 1000" aria-hidden="true">{"".join(parts)}</svg>'

def ico(path):
    return f'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{path}</svg>'

I = {
    "mail": '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/>',
    "copy": '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    "pound": '<path d="M18 7c0-5.3-8-5.3-8 0v13M6 20h12M6 13h8"/>',
    "cal": '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    "chart": '<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 6-6"/>',
    "user": '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    "bolt": '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    "clock": '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    "check": '<path d="M20 6 9 17l-5-5"/>',
    "shield": '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    "grow": '<path d="M23 6 13.5 15.5l-5-5L1 18"/><path d="M17 6h6v6"/>',
    "phone": '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
    "globe": '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/>',
    "pin": '<path d="M12 2v20M2 12h20"/>',
    "chat": '<path d="M21 11.5a8.4 8.4 0 0 1-11.9 7.6L3 21l1.9-6.1A8.4 8.4 0 1 1 21 11.5z"/>',
}

def head(section, n):
    return f'''<header class="pg-head">
  <div class="brand">{SEAL}<span>OMNI <b>TEMPUS</b></span></div>
  <div class="pg-section">{section}</div>
</header>'''

def foot(n):
    return f'''<footer class="pg-foot"><span class="motto">Tempus servamus · We save time</span><span>{CONTACT["web"]}</span><span class="pgn">__PGN__</span></footer>'''

PAGES = []

# ---------------------------------------------------------------- 1. Front cover
PAGES.append(f'''<section class="page front">
  <div class="front-main">
    <div class="front-seal">{SEAL}</div>
    <div class="front-name">OMNI <b>TEMPUS</b></div>
    <div class="front-tag">AI Automation Agency</div>
    <div class="front-rule"></div>
    <div class="front-slogan">Tempus servamus</div>
    <div class="front-slogan-en">We save time</div>
  </div>
  <div class="front-foot">
    <div class="front-doc">Client guide<small>Read before our call</small></div>
    <div class="fill"><small>Prepared for</small><span></span></div>
    <div class="fill"><small>Call date</small><span></span></div>
  </div>
</section>''')

# ---------------------------------------------------------------- 2. Introduction & contents
PAGES.append(f'''<section class="page cover intro-page">
  {clock_bg("clock-bg cover-clock")}
  {head("Introduction", 2)}
  <div class="cover-main">
    <span class="eyebrow">Client guide · Read before our call</span>
    <h1>Give your team<br>their time <span class="grad">back<span class="dot">.</span></span></h1>
    <p class="lede">How Omni Tempus finds the work that's quietly costing your business, and hands it to AI. It takes about five minutes to read, and it'll make our first call far more useful.</p>
    <ol class="contents">
      <li><b>01</b><span>The Reason</span><small>What busywork really costs</small></li>
      <li><b>02</b><span>The Plan</span><small>How we work, start to finish</small></li>
      <li><b>03</b><span>The Action</span><small>What we actually build</small></li>
      <li><b>04</b><span>The Results</span><small>What changes, and how we measure it</small></li>
      <li><b>05</b><span>Pricing</span><small>Clear prices, no long contracts</small></li>
    </ol>
  </div>
  {foot(2)}
</section>''')

# ---------------------------------------------------------------- 2. The Reason
tasks = [("copy", "Typing the same data into two or three systems"),
         ("mail", "Sorting the inbox and writing the same replies"),
         ("pound", "Chasing unpaid invoices"),
         ("cal", "Booking, rescheduling and sending reminders"),
         ("user", "Following up leads, often too late"),
         ("chart", "Building the same report every week")]
PAGES.append(f'''<section class="page">
  {head("01 · The Reason", 2)}
  <div class="pg-body">
    <span class="eyebrow">01 · The Reason</span>
    <h2>The most expensive work is the work <span class="accent">nobody sees.</span></h2>
    <p class="intro">Every business has tasks that repeat every day or every week. Each one feels small, so nobody measures it. Nobody sends you an invoice for it either. But added up across a team and a year, it's one of the biggest costs your business has, and it never shows up on a balance sheet.</p>

    <div class="two">
      <div>
        <h3>Where the time usually goes</h3>
        <ul class="tasks">{"".join(f'<li><i>{ico(I[k])}</i>{t}</li>' for k, t in tasks)}</ul>
      </div>
      <div>
        <h3>Signs it's costing you</h3>
        <ul class="ticks">
          <li>Enquiries wait hours, or days, for a reply</li>
          <li>The same information gets typed in more than once</li>
          <li>Small mistakes creep in and take time to fix</li>
          <li>People stay late to catch up on admin</li>
          <li>Follow-ups depend on someone remembering</li>
          <li>You can't grow without hiring more admin help</li>
        </ul>
      </div>
    </div>

    <div class="example">
      <span class="eyebrow">An example</span>
      <div class="sum">
        <div><b>5</b><small>people</small></div><em>×</em>
        <div><b>8 hrs</b><small>a week each on repetitive work</small></div><em>×</em>
        <div><b>£20</b><small>an hour, wage + overheads</small></div><em>×</em>
        <div><b>46</b><small>working weeks</small></div><em>=</em>
        <div class="total"><b>£36,800</b><small>a year</small></div>
      </div>
      <p>Automate 60% of that and the business gets back <strong>£22,080 and 1,104 hours a year</strong>. That's about 147 working days.</p>
      <p class="note">An illustration, not a quote. We work out your real figures together on the call.</p>
    </div>
  </div>
  {foot(2)}
</section>''')

# ---------------------------------------------------------------- 3. The Plan
steps = [
    ("Discovery call", "We learn how your business runs day to day: who does what, which tools you use, and where things wait or slip.",
     "Walk us through a typical week. No preparation needed beyond the last page."),
    ("Cost & opportunity map", "We list the repetitive tasks we found, put an hours and pounds figure on each, and rank them by what automating them would return.",
     "A clear written plan with costs, so you can decide with no obligation."),
    ("Build & test", "We build the automations around the tools you already use, and test them on real work alongside your team before anything goes live.",
     "Updates as we go, and a say before anything changes."),
    ("Launch & support", "We switch it on, show your team how it works, then keep monitoring and improving it.",
     "A system that keeps saving time long after launch day."),
]
PAGES.append(f'''<section class="page">
  {head("02 · The Plan", 3)}
  <div class="pg-body">
    <span class="eyebrow">02 · The Plan</span>
    <h2>A simple plan, from <span class="accent">first call</span> to first hour saved.</h2>
    <p class="intro">You always know what's happening, what it costs and what it will return. No jargon, and nothing changes in your business without your sign-off.</p>
    <ol class="steps">
      {"".join(f'<li><div class="step-n">0{i+1}</div><div><h3>{t}</h3><p>{d}</p><p class="you"><b>You get</b>{y}</p></div></li>' for i, (t, d, y) in enumerate(steps))}
    </ol>
    <div class="promise">
      <div><i>{ico(I["shield"])}</i><b>ROI first</b><span>If something won't save you more than it costs, we'll tell you, and we won't build it.</span></div>
      <div><i>{ico(I["user"])}</i><b>People first</b><span>Automation frees your team up for better work. It doesn't push them out.</span></div>
      <div><i>{ico(I["chat"])}</i><b>Plain English</b><span>You'll always understand what we've built and why.</span></div>
    </div>
  </div>
  {foot(3)}
</section>''')

# ---------------------------------------------------------------- 4. The Action
actions = [
    ("user", "Lead follow-up", "New enquiries sit in an inbox until someone gets to them.", "Every lead gets a reply within minutes and lands in your CRM, with follow-ups scheduled."),
    ("mail", "Inbox triage", "Someone spends the first hour of each day sorting email.", "Emails are sorted, tagged and given a draft reply ready to check and send."),
    ("pound", "Invoice chasing", "Reminders go out when someone remembers.", "Polite reminders go out on schedule, and you're told who has paid."),
    ("copy", "Data entry", "The same details are typed into several systems.", "Information is entered once and flows to every system that needs it."),
    ("chart", "Reporting", "A weekly report takes half a day to pull together.", "The report builds itself and arrives in your inbox."),
    ("cal", "Bookings & reminders", "Phone and email tag to arrange a time.", "Customers book and reschedule themselves, and reminders go out automatically."),
]
PAGES.append(f'''<section class="page">
  {head("03 · The Action", 4)}
  <div class="pg-body">
    <span class="eyebrow">03 · The Action</span>
    <h2>What we <span class="accent">actually build.</span></h2>
    <p class="intro">AI agents and automated workflows that take over repetitive tasks, built around the tools you already use. Some typical examples:</p>
    <div class="actions">
      {"".join(f'<div class="act"><div class="act-h"><i>{ico(I[k])}</i><h3>{t}</h3></div><p class="before"><b>Before</b>{b}</p><p class="after"><b>After</b>{a}</p></div>' for k, t, b, a in actions)}
    </div>
    <div class="two tight">
      <div class="panel">
        <h3>Works with the tools you already use</h3>
        <p>Email (Gmail and Outlook), spreadsheets (Excel and Google Sheets), your CRM, calendars, accounting software and more. No rip-and-replace.</p>
      </div>
      <div class="panel">
        <h3>What we need from you</h3>
        <ul class="ticks small">
          <li>One main point of contact</li>
          <li>Access to the tools involved</li>
          <li>A little of your team's time to give feedback during testing</li>
        </ul>
      </div>
    </div>
  </div>
  {foot(4)}
</section>''')

# ---------------------------------------------------------------- 5. The Results
results = [("clock", "Hours back every week", "Your team spends its time on customers and growth, not copy-and-paste."),
           ("check", "Fewer mistakes", "Tasks run the same way every time, with no typos or forgotten steps."),
           ("bolt", "Faster replies", "Customers and leads hear back in minutes, not hours."),
           ("shield", "Nothing slips", "Follow-ups, reminders and chasers happen without anyone remembering."),
           ("grow", "Room to grow", "Take on more work without adding more admin headcount.")]
PAGES.append(f'''<section class="page">
  {head("04 · The Results", 5)}
  <div class="pg-body">
    <span class="eyebrow">04 · The Results</span>
    <h2>Results you can <span class="accent">measure.</span></h2>
    <p class="intro">Before we build anything, we agree what success looks like, in hours and pounds. Then we track it.</p>

    <div class="results">{"".join(f'<div class="res"><i>{ico(I[k])}</i><div><h3>{t}</h3><p>{d}</p></div></div>' for k, t, d in results)}</div>

    <div class="measure">
      <div>
        <h3>How we measure it</h3>
        <ol class="mini">
          <li><b>Baseline.</b> Before we build, we record how long each task takes today and what it costs.</li>
          <li><b>Track.</b> After launch, we measure the time each automation saves.</li>
          <li><b>Review.</b> We go through the numbers with you regularly and improve what we can.</li>
        </ol>
      </div>
      <div class="bars">
        <span class="eyebrow">The example from page 3</span>
        <div class="bar-row"><small>Before</small><div class="bar"><span style="width:100%"></span></div><b>40 hrs a week</b></div>
        <div class="bar-row"><small>After</small><div class="bar"><span class="after" style="width:40%"></span></div><b>16 hrs a week</b></div>
        <p><strong>24 hours a week</strong> handed back to the team. That's £22,080 a year in the example.</p>
        <p class="note">Illustrative figures. Yours will come from your cost &amp; opportunity map.</p>
      </div>
    </div>
  </div>
  {foot(5)}
</section>''')

# ---------------------------------------------------------------- 6. Pricing
def price_card(title, price, unit, desc, items=(), cls=""):
    lis = "".join(f"<li>{i}</li>" for i in items)
    ul = f'<ul class="ticks small">{lis}</ul>' if items else ""
    pre = ""
    if unit.startswith("from"):  # "From £1,495", "From £195 a month"
        pre = '<small class="pre">From</small>'
        unit = "a month" if "month" in unit else ""
    return (f'<div class="price-card {cls}"><h3>{title}</h3>'
            f'<div class="price">{pre}<b>{price}</b><small>{unit}</small></div><p>{desc}</p>{ul}</div>')

PAGES.append(f"""<section class="page">
  {head("05 · Pricing", 6)}
  <div class="pg-body">
    <span class="eyebrow">05 · Pricing</span>
    <h2>Clear prices. <span class="accent">No long contracts.</span></h2>
    <p class="intro">Every project starts with a free call, and you'll always have a fixed written quote before any work begins. If something won't pay for itself, we'll say so.</p>

    <h4 class="tier">1 · Start here</h4>
    <div class="price-row two-up">
      {price_card("Discovery call", "Free", "30 minutes", "We learn how your business runs and spot the biggest time drains. No obligation.")}
      {price_card("Cost &amp; opportunity map", "£495", "fixed price", "Every repetitive task we find, with an hours and pounds figure on each and a written plan. <strong>Taken off your build cost if you go ahead.</strong>", cls="gold-card")}
    </div>

    <h4 class="tier">2 · Build</h4>
    <div class="price-row three-up">
      {price_card("Starter", "£1,495", "from", "One automation, built, tested and launched.", ["e.g. lead follow-up or invoice chasing", "Set up in your existing tools", "Team walkthrough at launch"])}
      {price_card("Growth", "£3,500", "from", "Two or three connected automations, or an AI agent.", ["e.g. enquiries, bookings and CRM working together", "Built and tested with your team", "Team walkthrough at launch"], cls="red-card")}
      {price_card("Custom", "Quoted", "typically £5,000+", "Larger projects across several systems or departments.", ["Scoped from your cost &amp; opportunity map", "Delivered in stages"])}
    </div>

    <h4 class="tier">3 · Keep it running</h4>
    <div class="price-row two-up">
      {price_card("Care plan", "£195", "from, per month", "We monitor everything we've built, fix issues and make small changes.")}
      {price_card("Growth plan", "£495", "from, per month", "Everything in Care, plus a monthly review and new improvements to save you more time.")}
    </div>

    <div class="small-print">
      <div><b>Monthly rolling</b>Plans run month to month. Cancel any time with 30 days' notice.</div>
      <div><b>Software &amp; AI usage</b>Paid at cost, straight to the providers. Typically £40 to £150 a month.</div>
      <div><b>No VAT</b>We're not VAT registered, so there's no VAT to add.</div>
    </div>
  </div>
  {foot(6)}
</section>""")

# ---------------------------------------------------------------- 7. Before our call
qs = ["Which tasks does your team repeat every day or every week?",
      "Where do things wait, slip or get forgotten?",
      "Which tools and systems do you use day to day?",
      "If you got 10 hours back each week, what would you do with them?",
      "Who else should join the call?"]
PAGES.append(f'''<section class="page">
  {head("Before our call", 7)}
  <div class="pg-body">
    <span class="eyebrow">Before our call</span>
    <h2>Get the most from <span class="accent">our call.</span></h2>
    <p class="intro">Have a quick think about these questions. Rough answers are perfect. Jot down a few tasks below and bring them along.</p>
    <ol class="questions">{"".join(f"<li>{q}</li>" for q in qs)}</ol>

    <table class="sheet">
      <thead><tr><th>Repetitive task</th><th>Who does it</th><th>Hours a week</th></tr></thead>
      <tbody>{"<tr><td></td><td></td><td></td></tr>" * 5}</tbody>
    </table>

    <div class="two closing">
      <div class="founder">
        <span class="eyebrow">Who you'll speak to</span>
        <h3>Jonny, Founder</h3>
        <p>I've worked at a Big 4 firm, in the mining industry and in recruitment, and travelled the world along the way. In every one of those places I saw good people losing hours to work nobody noticed. Away from my desk I run marathons and ultra marathons, so I know what it takes to go the distance, and that's how I work with clients.</p>
      </div>
      <div class="contact">
        <span class="eyebrow">Get in touch</span>
        <ul>
          <li><i>{ico(I["mail"])}</i>{CONTACT["email"]}</li>
          <li><i>{ico(I["phone"])}</i>{CONTACT["phone"]}</li>
          <li><i>{ico(I["chat"])}</i>WhatsApp {CONTACT["whatsapp"]}</li>
          <li><i>{ico(I["globe"])}</i>{CONTACT["web"]}</li>
        </ul>
        <div class="seal-sign">{SEAL}<span>Tempus servamus<br><small>We save time</small></span></div>
      </div>
    </div>
  </div>
  {foot(7)}
</section>''')

def number_pages(pages):
    total = len(pages)
    out = []
    for i, pg in enumerate(pages, start=1):
        out.append(pg.replace("__PGN__", f"{i:02d} / {total:02d}"))
    return "".join(out)

CSS = (HERE / "guide.css").read_text()
html = f'''<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<title>Omni Tempus | Client Guide</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700&family=Inter:wght@400;500;600&family=Unbounded:wght@500;600&display=swap" rel="stylesheet">
<style>{CSS}</style>
</head>
<body>
{number_pages(PAGES)}
</body>
</html>
'''
out_html = HERE / "client-guide.html"
out_html.write_text(html)

js = textwrap.dedent(f"""
const {{ chromium }} = require('playwright');
(async () => {{
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto('file://{out_html}', {{ waitUntil: 'networkidle' }});
  await p.evaluate(() => document.fonts.ready);
  await p.pdf({{ path: '{HERE / "Omni-Tempus-Client-Guide.pdf"}', format: 'A4', printBackground: true, preferCSSPageSize: true }});
  await p.setViewportSize({{ width: 794, height: 1123 }});
  const pages = await p.$$('.page');
  for (let i = 0; i < pages.length; i++) await pages[i].screenshot({{ path: process.env.PREVIEW_DIR + '/guide-p' + (i + 1) + '.png' }});
  await b.close();
}})();
""")
import os
env = dict(os.environ, PREVIEW_DIR=os.environ.get("PREVIEW_DIR", str(HERE)))
subprocess.run(["node", "-e", js], check=True, env=env)
print("built", out_html)
