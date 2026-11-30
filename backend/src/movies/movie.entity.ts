import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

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

  @Property()
  duration!: number;

  @Property({ nullable: true })
  releaseYear?: number | null;

  @Property({ nullable: true, length: 500 })
  posterUrl?: string;

  @Property({ nullable: true, length: 500 })
  bannerUrl?: string;

  @Property({ nullable: true, length: 500 })
  trailerUrl?: string;

  @Property({ nullable: true, unique: true, length: 64 })
  seedKey?: string;

  @Property({ default: true })
  active = true;
}
