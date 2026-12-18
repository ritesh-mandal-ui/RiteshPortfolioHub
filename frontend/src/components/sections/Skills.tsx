const skillGroups = [
  {
    title: "Programming Languages",
    description: "Core programming and database querying.",
    skills: ["Python", "Java", "C", "SQL"],
  },
  {
    title: "Data Analytics & Visualization",
    description: "Working with data, analysis and dashboards.",
    skills: [
      "Microsoft Excel",
      "Power BI",
      "Data Cleaning",
      "Data Analysis",
      "Data Visualization",
      "Dashboard Development",
    ],
  },
  {
    title: "AI & Machine Learning",
    description: "Building and evaluating intelligent models.",
    skills: [
      "Machine Learning",
      "Deep Learning",
      "Computer Vision",
      "CNNs",
      "Feature Extraction",
      "Embeddings",
      "Model Evaluation",
    ],
  },
  {
    title: "Libraries & Frameworks",
    description: "Tools used across data, AI and application development.",
    skills: [
      "PyTorch",
      "Scikit-learn",
      "OpenCV",
      "NumPy",
      "Pandas",
      "Matplotlib",
    ],
  },
  {
    title: "Web Development",
    description: "Frontend, backend and API development.",
    skills: ["HTML", "CSS", "JavaScript", "React.js", "Flask", "REST APIs"],
  },
  {
    title: "Generative AI & Tools",
    description: "AI workflows, development tools and platforms.",
    skills: [
      "LLM Fundamentals",
      "Prompt Engineering",
      "Git",
      "GitHub",
      "VS Code",
      "Jupyter Notebook",
      "Google Colab",
    ],
  },
  {
    title: "Computer Science Fundamentals",
    description: "Foundational concepts in software and computing.",
    skills: [
      "Data Structures & Algorithms",
      "Object-Oriented Programming",
      "DBMS",
      "Operating Systems",
    ],
  },
];

export default function Skills() {
  return (
    <section className="skills-section container" id="skills">
      <div className="skills-heading">
        <p className="section-eyebrow">MY TECHNICAL TOOLKIT</p>
        <h2>
          Skills I use to turn ideas into{" "}
          <span className="gradient-text">solutions.</span>
        </h2>
        <p className="skills-intro">
          A growing toolkit across AI/ML, data analytics and full-stack
          development, built through coursework, training and hands-on projects.
        </p>
      </div>

      <div className="skills-grid">
        {skillGroups.map((group) => (
          <article className="skill-card" key={group.title}>
            <h3>{group.title}</h3>
            <p>{group.description}</p>
            <div className="skill-tags">
              {group.skills.map((skill) => (
                <span className="skill-tag" key={skill}>
                  {skill}
                </span>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
