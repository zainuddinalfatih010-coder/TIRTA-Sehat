const RADIUS = 273;
const HALF_GAP = 4.5;

function arc(index) {
  const point = (degrees) => `${Math.sin((degrees * Math.PI) / 180) * RADIUS} ${-Math.cos((degrees * Math.PI) / 180) * RADIUS}`;
  return `M${point(index * 90 + HALF_GAP)}A${RADIUS} ${RADIUS} 0 0 1 ${point(index * 90 + 90 - HALF_GAP)}`;
}

/** Empat busur di sekeliling gambar: selesai, sedang dikerjakan, dan nanti. */
export function StepArcs({ done, current }) {
  return (
    <svg className="arcs" viewBox="-300 -300 600 600" aria-hidden="true">
      {done.map((isDone, index) => <path key={index} d={arc(index)} className={isDone ? "is-done" : index === current ? "is-now" : ""} />)}
    </svg>
  );
}
