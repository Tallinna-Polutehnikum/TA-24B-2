import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

export type MovieSeatType = {
  row: number;
  seat: number;
  type: 'vip' | 'double';
};

export const DEFAULT_MOVIE_SEAT_TYPES: MovieSeatType[] = [
  { row: 0, seat: 1, type: 'vip' },
  { row: 0, seat: 2, type: 'vip' },
  { row: 0, seat: 3, type: 'vip' },
  { row: 0, seat: 4, type: 'vip' },
  { row: 0, seat: 5, type: 'vip' },
  { row: 0, seat: 6, type: 'vip' },
  { row: 7, seat: 1, type: 'double' },
  { row: 7, seat: 3, type: 'double' },
  { row: 7, seat: 5, type: 'double' },
  { row: 7, seat: 7, type: 'double' },
  { row: 7, seat: 9, type: 'double' },
];

@Entity()
export class Movie {
  @PrimaryKey()
  id!: number;

  @Property({ length: 160 })
  title!: string;

  @Property({ length: 80 })
  genre!: string;

  @Property({ type: 'text' })
  description!: string;

  @Property({ type: 'json', nullable: true })
  seatTypes: MovieSeatType[] | null = DEFAULT_MOVIE_SEAT_TYPES.map(seatType => ({ ...seatType }));

  @Property()
  duration!: number;

  @Property({ type: 'integer', nullable: true })
  releaseYear?: number | null;

  @Property({ nullable: true, length: 32 })
  ageRating?: string | null;

  @Property({ nullable: true, length: 500 })
  posterUrl?: string;

  @Property({ nullable: true, length: 500 })
  bannerUrl?: string;

  @Property({ nullable: true, length: 500 })
  trailerUrl?: string;

  @Property({ type: 'string', nullable: true, unique: true, length: 64 })
  seedKey?: string | null;

  @Property({ type: 'datetime', nullable: true })
  rentalEndsAt?: Date;

  @Property({ default: true })
  active = true;
}
