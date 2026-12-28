import { SOLUTIONS } from "../data/solutions.js";
import { pictureUrl } from "../gambar/assets.js";

// Letak benda di dalam gelembung menurut banyaknya: [tengah x, dasar y, lebar], dalam persen garis tengah.
const PLACES = {
  1: [[50, 80, 44]],
  2: [[35, 76, 38], [67, 80, 41]],
  3: [[28, 71, 34], [71, 70, 37], [50, 88, 34]],
  4: [[27, 68, 32], [70, 66, 34], [37, 87, 32], [67, 88, 30]],
};

/** Gelembung kaca berisi benda-benda paketnya. */
export function PackageBubble({ ids }) {
  return (
    <span className="bubble-glass" aria-hidden="true">
      {ids.map((id, index) => {
        const [x, y, width] = PLACES[ids.length][index];
        return <img key={id} src={pictureUrl(SOLUTIONS[id].thumb)} alt="" style={{ left: `${x}%`, bottom: `${100 - y}%`, width: `${width}%` }} />;
      })}
    </span>
  );
}
