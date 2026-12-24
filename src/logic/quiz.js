import { TERMS } from "../data/terms.js";

const at = (index) => TERMS[index % TERMS.length];

/** Satu soal dengan tiga pilihan. Letak jawaban benar berpindah, tetapi selalu sama untuk nomor yang sama. */
export function quizQuestion(round) {
  const start = round * 5;
  const answer = at(start);
  const choices = [at(start + 3), at(start + 7)];
  choices.splice((round * 2 + 1) % 3, 0, answer);
  return { answer, choices };
}

/** Kata pilihan yang berganti setiap hari. */
export function wordOfTheDay(date) {
  return at(Math.floor(date.getTime() / 86_400_000));
}
