import { FormEvent, ReactNode, useState } from 'react';
import Stage from './Stage';
import { about, expertise, principles, services, site } from './data/portfolio';
import { projects } from './data/projects';

const Ext = ({ href, children, className }: { href: string; children: ReactNode; className?: string }) => (
  <a href={href} className={className} target="_blank" rel="noopener noreferrer">{children} ↗</a>
);
const NAV = ['About', 'Expertise', 'Services', 'Projects', 'Contact'];
const Links = () => <>{NAV.map((n) => <a key={n} href={`#${n.toLowerCase()}`}>{n}</a>)}<Ext href={site.company}>The Wize Company</Ext></>;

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
        <h2>Discuss your project</h2>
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
      <Stage />
      <header>
        <a className="brand" href="#top">Rahul Rawat</a>
        <button className="menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>Menu</button>
        <nav className={menu ? 'open' : ''} onClick={() => setMenu(false)}><Links /></nav>
      </header>
      <main>
        <section id="top" className="hero">
          <p className="kicker">Structural steel detailing and professional leadership</p>
          <h1>Building confidence through precision.</h1>
          <p className="lead">I’m Rahul Rawat, Founder &amp; Owner of The Wize Company. We support steel fabricators and contractors with structural steel detailing.</p>
          <p className="actions"><a className="btn primary" href="#expertise">Explore my expertise</a><a className="btn" href="#contact">Get in touch</a></p>
        </section>
        <section id="about" className="wrap split">
          <img className="portrait" src="/images/rahul-portrait.webp" alt="Portrait of Rahul Rawat" width="900" height="1200" loading="lazy" />
          <div>
            <h2>Detail with purpose</h2>
            {about.map((p) => <p key={p}>{p}</p>)}
            <dl>{principles.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
          </div>
        </section>
        <section id="expertise" className="band"><div className="wrap">
          <h2>Expertise</h2>
          <ul className="tags">{expertise.map((e) => <li key={e}>{e}</li>)}</ul>
        </div></section>
        <section id="services" className="wrap">
          <h2>Services from The Wize Company</h2>
          {services.map(([n, d, s]) => <article className="row" key={s}><h3>{n}</h3><p>{d}</p><Ext href={`${site.company}/${s}/`}>Details</Ext></article>)}
        </section>
        <section id="projects" className="wrap">
          <h2>Selected company projects</h2>
          <article className="feature">
            <div className="shots">{first.images!.map((src) => <img key={src} src={src} alt={`${first.name} steel model view`} loading="lazy" />)}</div>
            <h3>{first.name}</h3>
            <p>{first.location}. {first.type}, {first.tons} tons of steel.</p>
            <Ext href={`${site.company}/project/${first.slug}/`}>Project page</Ext>
          </article>
          <div className="grid">{rest.map((p) => <article key={p.slug}><h3>{p.name}</h3><p>{p.location}</p><Ext href={`${site.company}/project/${p.slug}/`}>Project page</Ext></article>)}</div>
        </section>
        <section id="company" className="band"><div className="wrap">
          <h2>The Wize Company</h2>
          <p>A structural steel detailing company based in Dehradun, supporting steel construction projects across the United States and beyond.</p>
          <Ext className="btn primary" href={site.company}>Visit the company website</Ext>
        </div></section>
        <Contact />
      </main>
      <footer className="wrap">
        <p>Rahul Rawat, Founder &amp; Owner. Precision in every detail.</p>
        <nav aria-label="Footer"><Links /><Ext href={site.linkedin}>LinkedIn</Ext></nav>
        <p>© {new Date().getFullYear()} Rahul Rawat</p>
      </footer>
    </>
  );
}
