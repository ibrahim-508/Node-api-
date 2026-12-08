import { useState } from "react";

function Question({ item, index }) {
  const [picked, setPicked] = useState(null);

  function choose(optionIndex) {
    if (picked !== null) return; // answer is locked once given
    setPicked(optionIndex);
  }

  function optionClass(optionIndex) {
    if (picked === null) return "option";
    if (optionIndex === item.correct_index) return "option is-correct";
    if (optionIndex === picked) return "option is-wrong";
    return "option is-muted";
  }

  return (
    <li className="question">
      <p className="question-text">
        {index + 1}. {item.question}
      </p>

      <div className="options">
        {item.options.map((option, i) => (
          <button
            key={i}
            className={optionClass(i)}
            onClick={() => choose(i)}
            disabled={picked !== null}
          >
            {option}
          </button>
        ))}
      </div>

      {picked !== null && (
        <p className="explanation">{item.explanation}</p>
      )}
    </li>
  );
}

export default function QuizCard({ set }) {
  return (
    <article className="card">
      <h2>Summary</h2>
      <p className="summary">{set.summary}</p>

      <h2>Questions</h2>
      <ol className="questions">
        {set.questions.map((item, i) => (
          <Question key={i} item={item} index={i} />
        ))}
      </ol>
    </article>
  );
}