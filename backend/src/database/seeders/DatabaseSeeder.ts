import { EntityManager } from '@mikro-orm/mysql';
import { Seeder } from '@mikro-orm/seeder';
import { Banner } from '../../banners/banner.entity';
import { Movie } from '../../movies/movie.entity';
import { Screening } from '../../movies/screening.entity';
import { MovieSeedData } from './movie-seed-data';
import { builtInBannersV1, builtInMoviesV1 } from './built-in-catalog-v1';

export class DatabaseSeeder extends Seeder {
  async run(em: EntityManager): Promise<void> {
    for (const data of builtInMoviesV1) {
      const existingMovie = await em.findOne(Movie, { seedKey: data.seedKey });
      if (!existingMovie) {
        em.persist(em.create(Movie, data));
      } else {
        if (existingMovie.trailerUrl == null && data.trailerUrl) existingMovie.trailerUrl = data.trailerUrl;
        if (existingMovie.releaseYear == null) existingMovie.releaseYear = data.releaseYear;
        if (existingMovie.ageRating == null && 'ageRating' in data) existingMovie.ageRating = data.ageRating;
      }
    }

    for (const data of builtInBannersV1) {
      const existingBanner = await em.findOne(Banner, { seedKey: data.seedKey });
      if (!existingBanner) em.persist(em.create(Banner, { ...data, active: true }));
    }

    await em.flush();
    const mainMovies = await em.find(Movie, { seedKey: { $like: 'builtin-%' }, active: true }, { orderBy: { id: 'ASC' } });
    const moviesToUpdate = new Map(mainMovies.map((movie) => [movie.id, movie]));
    const existingSeededScreenings = await em.find(
      Screening,
      { seedKey: { $like: 'faker-screening-%' } },
      { populate: ['movie'] },
    );

    for (const screening of existingSeededScreenings) {
      if (screening.movie.active) moviesToUpdate.set(screening.movie.id, screening.movie);
    }

    await MovieSeedData.seedRelatedData(em, [...moviesToUpdate.values()], false);
  }
}
