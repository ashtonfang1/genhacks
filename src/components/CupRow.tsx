interface Props {
  cups: number;
  perPerson?: boolean;
}

/** A row of 250 ml cups. Ten cups read faster than "about ten cups". */
export default function CupRow({ cups, perPerson = false }: Props) {
  const shown = Math.min(Math.max(0, cups), 10);

  return (
    <div className="cup-wrap">
      <span
        className="cup-row"
        role="img"
        aria-label={`${cups} cups of 250 ml${perPerson ? ' per person' : ''}`}
      >
        {Array.from({ length: shown }, (_, index) => (
          <svg key={index} viewBox="0 0 12 16" aria-hidden="true">
            <path className="cup-outline" d="M1.6 2.2h8.8l-1.2 11.6H2.8L1.6 2.2Z" />
            <path className="cup-water" d="M2.5 7.4h7l-.7 5.6H3.2L2.5 7.4Z" />
          </svg>
        ))}
        {cups > shown && <span className="cup-more">+{cups - shown}</span>}
      </span>
      <span className="cup-caption">
        {cups} × 250 ml{perPerson ? ' each' : ''}
      </span>
    </div>
  );
}
