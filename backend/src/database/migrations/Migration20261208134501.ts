import { Migration } from '@mikro-orm/migrations';
import { builtInBannersV1, builtInMoviesV1 } from '../seeders/built-in-catalog-v1';

export class Migration20261208134501 extends Migration {
  override async up(): Promise<void> {
    const knex = this.getKnex();

    await this.execute(knex('movie')
      .insert(builtInMoviesV1.map(movie => ({
        seed_key: movie.seedKey,
        title: movie.title,
        genre: movie.genre,
        release_year: movie.releaseYear,
        duration: movie.duration,
        description: movie.description,
        poster_url: movie.posterUrl,
        banner_url: movie.bannerUrl ?? null,
        trailer_url: movie.trailerUrl ?? null,
        active: movie.active,
      })))
      .onConflict('seed_key').merge(['seed_key']));

    await this.execute(knex('banner')
      .insert(builtInBannersV1.map(banner => ({
        seed_key: banner.seedKey,
        title: banner.title,
        subtitle: banner.subtitle,
        image: banner.image,
        active: true,
      })))
      .onConflict('seed_key').merge(['seed_key']));
  }
}
