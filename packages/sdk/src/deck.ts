/**
 * Card ids returned by CardEntropy run 0..51: `rank = id % 13` (0=Ace ...
 * 12=King), `suit = id / 13` (0=Spades, 1=Hearts, 2=Diamonds, 3=Clubs).
 * This must stay in lockstep with CardDeck.sol's encoding.
 */
export const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"] as const;
export const SUITS = ["Spades", "Hearts", "Diamonds", "Clubs"] as const;
export const SUIT_SYMBOLS = ["♠", "♥", "♦", "♣"] as const;

export interface DecodedCard {
  id: number;
  rank: (typeof RANKS)[number];
  suit: (typeof SUITS)[number];
  suitSymbol: (typeof SUIT_SYMBOLS)[number];
  label: string;
}

export function decodeCard(id: number): DecodedCard {
  if (id < 0 || id > 51) throw new Error(`decodeCard: id ${id} out of range 0-51`);
  const rank = RANKS[id % 13];
  const suitIndex = Math.floor(id / 13);
  const suit = SUITS[suitIndex];
  const suitSymbol = SUIT_SYMBOLS[suitIndex];
  return { id, rank, suit, suitSymbol, label: `${rank}${suitSymbol}` };
}

export function decodeCards(ids: readonly number[]): DecodedCard[] {
  return ids.map(decodeCard);
}
