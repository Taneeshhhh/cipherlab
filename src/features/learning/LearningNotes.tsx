import { useId } from 'react';
import { learningLevels, type LearningContent } from './content';
import './learning.css';

export function LearningNotes({ content }: { content: LearningContent }) {
  const notesId = useId();

  return (
    <section className="learning-notes" aria-labelledby={notesId}>
      <h2 id={notesId}>Study notes</h2>
      {learningLevels.map((level) => {
        const { paragraphs, terminology, examples, references } = content[level];

        return (
          <section className="learning-level" key={level} aria-labelledby={`${notesId}-${level}`}>
            <h3 id={`${notesId}-${level}`}>{level}</h3>
            <div className="learning-reading">
              {paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              {terminology && (
                <dl className="learning-terms">
                  {terminology.map(({ term, definition }) => (
                    <div key={term}><dt>{term}</dt><dd>{definition}</dd></div>
                  ))}
                </dl>
              )}
              {examples?.map(({ title, prompt, inputs }) => (
                <div className="learning-example" key={title}>
                  <h4>{title}</h4>
                  <p>{prompt}</p>
                  <dl aria-label="Example inputs">
                    {Object.entries(inputs).map(([label, value]) => (
                      <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
                    ))}
                  </dl>
                </div>
              ))}
              {references && (
                <ul className="learning-references">
                  {references.map(({ title, href }) => (
                    <li key={href}><a className="text-link" href={href} rel="noreferrer">{title}</a></li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        );
      })}
    </section>
  );
}
