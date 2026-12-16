import { FormEvent, ReactNode, useState } from 'react';
import Stage from './Stage';
import { about, expertise, principles, services, site } from './data/portfolio';
import { projects } from './data/projects';

const Ext = ({ href, children, className }: { href: string; children: ReactNode; className?: string }) => (
  <a href={href} className={className} target="_blank" rel="noopener noreferrer">{children} ↗</a>
);
const NAV = ['About', 'Approach', 'Expertise', 'Work', 'Contact'];
const Links = () => <>{NAV.map((n) => <a key={n} href={`#${n.toLowerCase()}`}>{n}</a>)}<Ext href={site.company}>The Wize Company</Ext></>;

const Chapter = ({ n, t, line }: { n: number; t: string; line: string }) => (
  <p className="chapter"><b>Chapter {n}: {t}</b><span>{line}</span></p>
);

function Contact() {
  const [opened, setOpened] = useState(false);
  const send = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const body = `Name: ${f.name}\nCompany: ${f.company}\nEmail: ${f.email}\nProject requirements: ${f.requirements}\n\n${f.message}`;
    location.href = `mailto:${site.email}?subject=${encodeURIComponent('Project enquiry from ' + f.company)}&body=${encodeURIComponent(body)}`;
    setOpened(true);
  };
  return (
    <section id="contact" className="wrap split">
      <div>
        <Chapter n={6} t="Your project" line="The next frame could be yours." />
          <h2>Talk to me about your project</h2>
        <p>For US steel fabricators and contractors.</p>
        <p><a href={`mailto:${site.email}`}>{site.email}</a><br /><a href={`tel:${site.phone.replace(/ /g, '')}`}>{site.phone}</a><br />{site.address}</p>
        <p><Ext href={site.linkedin}>LinkedIn</Ext></p>
      </div>
      <form onSubmit={send}>
        {[['name', 'Name', 'text'], ['company', 'Company', 'text'], ['email', 'Business email', 'email'], ['requirements', 'Project requirements', 'text']].map(([n, l, t]) => (
          <label key={n}>{l}<input name={n} type={t} required={n !== 'requirements'} /></label>
        ))}
        <label>Message<textarea name="message" rows={4} required /></label>
        <button className="btn primary">Open email draft</button>
        <p role="status">{opened ? 'Your email app should now show a draft. Nothing is sent until you send it there.' : 'This opens your email app with the details filled in.'}</p>
      </form>
    </section>
  );
}

export default function App() {
  const [menu, setMenu] = useState(false);
  const [first, ...rest] = projects;
  return (
    <>
      <a className="skip" href="#about">Skip to content</a>
      <Stage />
      <header>
        <a className="brand" href="#top">Rahul Rawat</a>
        <button className="menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>Menu</button>
        <nav className={menu ? 'open' : ''} onClick={() => setMenu(false)}><Links /></nav>
      </header>
      <main>
        <section id="top" className="hero">
          <div className="intro">
            <h1>Rahul<br />Rawat</h1>
            <p className="role">Founder &amp; Owner, The Wize Company</p>
            <p className="lead">I build confidence through precision, with 15 years of professional experience behind the way I lead.</p>
            <p className="actions"><a className="btn primary" href="#contact">Talk to me</a><a className="btn" href="#about">My story</a></p>
          </div>
          <img className="me" src="/images/rahul-portrait.webp" alt="Rahul Rawat" width="900" height="1200" />
        </section>
        <section id="about" className="wrap">
          <Chapter n={1} t="The foundation" line="Who I am." />
          <h2>Detail with purpose</h2>
          {about.map((p) => <p key={p}>{p}</p>)}
        </section>
        <section id="approach" className="wrap">
          <Chapter n={2} t="The columns" line="What I hold every job to." />
          <h2>How I work</h2>
          <dl>{principles.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
        </section>
        <section id="expertise" className="wrap">
          <Chapter n={3} t="The beams" line="What I bring to your project." />
          <h2>My expertise</h2>
          <ul className="tags">{expertise.map((e) => <li key={e}>{e}</li>)}</ul>
          <p>Delivered through my company: {services.map(([n]) => n.toLowerCase()).join(', ')}.</p>
        </section>
        <section id="motto" className="quote">
          <blockquote>Detail with purpose, in every connection and every structure.</blockquote>
          <p>Rahul Rawat</p>
        </section>
        <section id="work" className="wrap">
          <Chapter n={5} t="The frame stands" line="Work from the company I lead." />
          <h2>Selected work</h2>
          <article className="feature">
            <div className="shots">{first.images!.map((src) => <img key={src} src={src} alt={`${first.name} steel model view`} loading="lazy" />)}</div>
            <h3>{first.name}</h3>
            <p>{first.location}. {first.type}, {first.tons} tons of steel.</p>
            <Ext href={`${site.company}/project/${first.slug}/`}>Project page</Ext>
          </article>
          <div className="grid">{rest.map((p) => <article key={p.slug}><h3>{p.name}</h3><p>{p.location}</p><Ext href={`${site.company}/project/${p.slug}/`}>Project page</Ext></article>)}</div>
        </section>
        <Contact />
      </main>
      <footer>
        <p>Rahul Rawat. Precision in every detail.</p>
        <nav aria-label="Footer"><Ext href={site.linkedin}>LinkedIn</Ext><Ext href={site.company}>The Wize Company</Ext></nav>
        <p>© {new Date().getFullYear()} Rahul Rawat</p>
      </footer>
    </>
  );
}
