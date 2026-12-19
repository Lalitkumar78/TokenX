import { useEffect, useRef, useState } from 'react';

// A single split-flap digit/character. Re-triggers its flip animation whenever
// `char` changes, mimicking mechanical departure-board displays.
const Flap = ({ char }) => {
  const [displayChar, setDisplayChar] = useState(char);
  const [flipping, setFlipping] = useState(false);
  const prevChar = useRef(char);

  useEffect(() => {
    if (char !== prevChar.current) {
      setFlipping(true);
      const timeout = setTimeout(() => {
        setDisplayChar(char);
        setFlipping(false);
        prevChar.current = char;
      }, 220);
      return () => clearTimeout(timeout);
    }
  }, [char]);

  return (
    <span className={`flap ${flipping ? 'flap--flipping' : ''}`}>
      <span className="flap__char">{flipping ? prevChar.current : displayChar}</span>
    </span>
  );
};

// counterLabel: e.g. "Counter 1"; code: e.g. "A-014"; waitingCount: number in line
const NowServingBoard = ({ counterLabel, code, waitingCount }) => {
  const chars = (code || '---').split('');

  return (
    <div className="board">
      <div className="board__label">{counterLabel}</div>
      <div className="board__row">
        {chars.map((c, i) => (
          <Flap key={i} char={c} />
        ))}
      </div>
      <div className="board__footer">
        {typeof waitingCount === 'number' ? `${waitingCount} waiting in line` : 'now serving'}
      </div>
    </div>
  );
};

export default NowServingBoard;
