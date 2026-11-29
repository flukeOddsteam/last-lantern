// Match complete English words and Thai terms, which may run into adjacent words.
const english =
  /\b(?:fuck(?:ing|er|ers|ed|s)?|shit(?:ty|head|s)?|bitch(?:es)?|asshole(?:s)?|motherfucker(?:s)?|cunt(?:s)?)\b/giu;
const thai = /(?:ไอ้เหี้ย|อีเหี้ย|เหี้ย|ควย|เย็ด|สัส|ไอ้สัด|อีดอก|แม่ง)/gu;
const formatCharacters = /\p{Cf}/gu;

export function filterChat(text: string) {
  const mask = (word: string) => "•".repeat([...word].length);
  return text
    .normalize("NFKC")
    .replace(formatCharacters, "")
    .replace(english, mask)
    .replace(thai, mask);
}
