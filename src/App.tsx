import { CareerBoard } from './CareerBoard'
import { aiNote, education, jobs, profile, projects, skills } from './content'

export function App() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <Projects />
        <AiNote />
        <Experience />
      </main>
      <Contact />
    </>
  )
}

function Header() {
  return (
    <header>
      <div className="inner">
        <b>{profile.name}</b>
        <nav>
          <a href="#projects">Projects</a>
          <a href="#experience">Experience</a>
          <a href="#contact">Contact</a>
        </nav>
      </div>
    </header>
  )
}

function Hero() {
  return (
    <section className="band hero">
      <div className="inner">
        <div>
          <h1>{profile.headline}</h1>
          <p>{profile.intro}</p>
          <div className="links">
            <a className="button" href="#contact">Contact me</a>
            <a href={profile.linkedin}>LinkedIn profile</a>
          </div>
        </div>
        <CareerBoard />
      </div>
    </section>
  )
}

function Projects() {
  return (
    <section className="band red" id="projects">
      <div className="inner">
        <h2>Projects</h2>
        <div className="projects">
          {projects.map((project) => (
            <article className="card" key={project.title}>
              <h3>{project.title}</h3>
              <p>{project.summary}</p>
              {project.tech && <p className="tech">{project.tech.join(', ')}</p>}
              {project.links && (
                <div className="links">
                  {project.links.map((link) => (
                    <a href={link.url} key={link.url}>{link.label}</a>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

function AiNote() {
  return (
    <section className="band ai">
      <div className="inner">
        <h2>{aiNote.title}</h2>
        <div>
          {aiNote.paragraphs.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </div>
      </div>
    </section>
  )
}

function Experience() {
  return (
    <section className="band" id="experience">
      <div className="inner">
        <h2>Experience</h2>
        {jobs.map((job) => (
          <article className="job" key={job.period}>
            <p className="soft">{job.period}</p>
            <div>
              <h3>{job.title}</h3>
              <p className="soft">{job.company}</p>
              {job.points && (
                <ul>
                  {job.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              )}
            </div>
          </article>
        ))}
        <div className="two">
          <div>
            <h2>Skills</h2>
            <dl className="skills">
              {skills.map((group) => (
                <div key={group.level}>
                  <dt>{group.level}</dt>
                  <dd>{group.items.join(', ')}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="education">
            <h2>Education</h2>
            {education.map((item) => (
              <div key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function Contact() {
  return (
    <footer className="band red" id="contact">
      <div className="inner">
        <h2>Contact</h2>
        <dl className="contact">
          <div>
            <dt>Email</dt>
            <dd><a href={`mailto:${profile.email}`}>{profile.email}</a></dd>
          </div>
          <div>
            <dt>LinkedIn</dt>
            <dd><a href={profile.linkedin}>aman-aggarwal-452803120</a></dd>
          </div>
          <div>
            <dt>Location</dt>
            <dd>{profile.location}</dd>
          </div>
        </dl>
      </div>
    </footer>
  )
}
