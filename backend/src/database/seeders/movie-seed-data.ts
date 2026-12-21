import { faker } from '@faker-js/faker';
import { LockMode, raw } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/mysql';
import { CinemaBuilding } from '../../movies/cinema-building.entity';
import { Creator } from '../../movies/creator.entity';
import { MovieCreator } from '../../movies/movie-creator.entity';
import { Movie } from '../../movies/movie.entity';
import { MovieRating } from '../../movies/movie-rating.entity';
import { Screening } from '../../movies/screening.entity';
import { TicketOrder } from '../../orders/ticket-order.entity';

const cinemaLocations = [
  { name: 'InterPlex Cinema', city: 'Tokmachka', address: 'Deckadensa 26' },
  { name: 'Shaffer Cinema', city: 'Tokmachka', address: 'Fletcher 14' },
  { name: 'In Cinematico', city: 'Tokmachka', address: 'Corvus 113' },
  { name: 'Apollyon Cinema', city: 'Tokmachka', address: 'Sabra-Barenza 11' },
  { name: 'CinemaCubed', city: 'Tokmachka', address: 'Great Cinderolla 57' },
  { name: 'HowToCinema', city: 'Tokmachka', address: 'Havarenko 88' },
];
const screeningBreakMinutes = 20;
const lastStartMinutes = 22 * 60 + 30;
const primeTimeStartMinutes = 18 * 60;
const primeTimeEndMinutes = 22 * 60;
const preferredPrimeTimeMinutes = 19 * 60;

interface OccupiedSlot {
  startsAt: number;
  endsAt: number;
}

export class MovieSeedData {
  private static receivesPrimeTime(movie: Movie) {
    const seedKey = movie.seedKey ?? '';
    return ['builtin-1', 'builtin-3', 'builtin-5'].includes(seedKey)
      || seedKey.startsWith('faker-generated-v1-')
      || seedKey.startsWith('faker-custom-v1-');
  }

  static async seedRelatedData(em: EntityManager, movies: Movie[], refreshExisting = true) {
    const buildings = await this.ensureCinemaBuildings(em);
    const creatorRoles = ['Director', 'Screenwriter', 'Producer'];

    for (const movie of movies) {
      const existingRating = await em.findOne(MovieRating, { movie });
      const ratingData = {
        score: faker.number.float({ min: 1, max: 10, fractionDigits: 1 }),
        voteCount: faker.number.int({ min: 50, max: 50000 }),
      };

      if (existingRating && refreshExisting) {
        em.assign(existingRating, ratingData);
      } else if (!existingRating) {
        em.persist(em.create(MovieRating, { movie, ...ratingData }));
      }

      for (let creatorIndex = 0; creatorIndex < creatorRoles.length; creatorIndex += 1) {
        const seedKey = `faker-creator-movie-${movie.id}-${creatorIndex + 1}`;
        const existingCreator = await em.findOne(Creator, { seedKey });
        const creator = existingCreator
          ? refreshExisting
            ? em.assign(existingCreator, { name: faker.person.fullName() })
            : existingCreator
          : em.create(Creator, { seedKey, name: faker.person.fullName() });

        if (!existingCreator) em.persist(creator);

        const existingCredit = await em.findOne(MovieCreator, { movie, creator });
        if (existingCredit && refreshExisting) {
          existingCredit.role = creatorRoles[creatorIndex];
        } else if (!existingCredit) {
          em.persist(em.create(MovieCreator, { movie, creator, role: creatorRoles[creatorIndex] }));
        }
      }

      await this.replaceScreeningsForMovie(em, movie, buildings, refreshExisting);
    }

    await em.flush();
  }

  private static async ensureCinemaBuildings(em: EntityManager) {
    const buildings: CinemaBuilding[] = [];

    for (const [index, location] of cinemaLocations.entries()) {
      const seedKey = `kinoproject-cinema-v1-${index + 1}`;
      let building = await em.findOne(CinemaBuilding, { seedKey });

      if (!building) {
        building = await em.findOne(CinemaBuilding, { seedKey: `faker-building-v1-${index + 1}` });
        if (building) {
          em.assign(building, { ...location, hallCount: 6, seedKey });
        } else {
          building = em.create(CinemaBuilding, { ...location, hallCount: 6, seedKey });
          em.persist(building);
        }
      } else {
        building.hallCount = 6;
      }

      buildings.push(building);
    }

    await em.flush();
    return buildings;
  }

  static async seedScreenings(em: EntityManager, movies: Movie[]) {
    const buildings = await this.ensureCinemaBuildings(em);
    for (const movie of movies) {
      await this.replaceScreeningsForMovie(em, movie, buildings, false);
    }
    await em.flush();
  }

  static async ensurePrimeTimeScreenings(em: EntityManager, movies: Movie[], now = new Date()) {
    const primeTimeMovies = movies.filter(movie => this.receivesPrimeTime(movie));
    if (primeTimeMovies.length === 0) return;

    const buildings = await this.ensureCinemaBuildings(em);
    for (const movie of primeTimeMovies) {
      const futureScreenings = await em.find(Screening, { movie, startsAt: { $gte: now } });
      if (futureScreenings.length === 0) continue;

      const latestStart = futureScreenings.reduce(
        (latest, screening) => screening.startsAt > latest ? screening.startsAt : latest,
        futureScreenings[0].startsAt,
      );
      const inferredEnd = this.addDays(this.startOfDay(latestStart), 1);
      const end = movie.rentalEndsAt && movie.rentalEndsAt > inferredEnd
        ? movie.rentalEndsAt
        : inferredEnd;
      await this.appendScreenings(em, movie, buildings, now, end, true);
    }
  }

  private static hashString(value: string) {
    let hash = 0;
    for (let index = 0; index < value.length; index += 1) {
      hash = (hash * 31 + value.charCodeAt(index)) % 2147483647;
    }
    return hash;
  }

  private static createSeededRandom(seed: number) {
    let state = seed || 1;
    return () => {
      state = (state * 16807) % 2147483647;
      return state / 2147483647;
    };
  }

  private static seededInt(random: () => number, min: number, max: number) {
    return Math.floor(random() * (max - min + 1)) + min;
  }

  private static languageForHall(hallNumber: number) {
    const languages = ['English', 'Estonian', 'Russian'];
    const index = ((hallNumber - 1) % languages.length + languages.length) % languages.length;
    return languages[index];
  }

  private static addDays(date: Date, days: number) {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
  }

  private static startOfDay(date: Date) {
    const result = new Date(date);
    result.setHours(0, 0, 0, 0);
    return result;
  }

  static async appendRental(
    em: EntityManager,
    movie: Movie,
    start: Date,
    until?: Date,
  ) {
    const buildings = await this.ensureCinemaBuildings(em);
    return this.appendScreenings(em, movie, buildings, start, until);
  }

  private static buildScreeningTimes(movie: Movie, includePrimeTime: boolean) {
    const times: number[] = [];
    for (let minutes = 10 * 60; minutes <= lastStartMinutes; minutes += movie.duration + screeningBreakMinutes) {
      times.push(minutes);
    }

    if (includePrimeTime && !times.some(minutes => this.isPrimeTime(minutes))) {
      times.push(preferredPrimeTimeMinutes);
    }

    return times.sort((first, second) => first - second);
  }

  private static isPrimeTime(minutes: number) {
    return minutes >= primeTimeStartMinutes && minutes <= primeTimeEndMinutes;
  }

  private static dateKey(date: Date) {
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
  }

  private static async replaceScreeningsForMovie(em: EntityManager, movie: Movie, buildings: CinemaBuilding[], refreshExisting: boolean) {
    if (buildings.length === 0) return;

    const existingScreenings = await em.find(
      Screening,
      { movie },
      { lockMode: LockMode.PESSIMISTIC_WRITE },
    );
    const screeningIds = existingScreenings.map((screening) => screening.id);
    const ticketOrders = screeningIds.length > 0
      ? await em.find(TicketOrder, {
        kind: 'ticket',
        screeningId: { $in: screeningIds },
      }, { fields: ['screeningId'] })
      : [];
    const bookedScreeningIds = new Set(ticketOrders.map((order) => order.screeningId));
    const generatedV7 = existingScreenings.filter((screening) => screening.seedKey?.startsWith(`faker-screening-v7-${movie.id}-`));

    for (const screening of existingScreenings) {
      screening.language = this.languageForHall(screening.hallNumber);
      const isGeneratedScreening =
        screening.seedKey?.startsWith('faker-screening-v1-') ||
        screening.seedKey?.startsWith(`faker-screening-v2-${movie.id}-`) ||
        screening.seedKey?.startsWith(`faker-screening-v3-${movie.id}-`) ||
        screening.seedKey?.startsWith(`faker-screening-v4-${movie.id}-`) ||
        screening.seedKey?.startsWith(`faker-screening-v5-${movie.id}-`) ||
        screening.seedKey?.startsWith(`faker-screening-v6-${movie.id}-`) ||
        (refreshExisting && screening.seedKey?.startsWith(`faker-screening-v7-${movie.id}-`));

      if (isGeneratedScreening && !bookedScreeningIds.has(screening.id) && !screening.blockedSeats?.length) {
        em.remove(screening);
      }
    }
    await em.flush();

    if (!refreshExisting && generatedV7.length > 0) {
      if (this.receivesPrimeTime(movie)) {
        await this.appendScreenings(em, movie, buildings, new Date(), movie.rentalEndsAt, true);
      }
      return;
    }
    await this.appendScreenings(em, movie, buildings, new Date());
  }

  private static async appendScreenings(
    em: EntityManager,
    movie: Movie,
    buildings: CinemaBuilding[],
    start: Date,
    until?: Date,
    primeTimeOnly = false,
  ): Promise<number> {
    if (!Number.isInteger(movie.duration) || movie.duration < 1) return 0;

    const firstDay = this.startOfDay(start);
    const end = until ?? this.addDays(
      firstDay,
      faker.number.int({ min: 7, max: 14 }),
    );

    movie.rentalEndsAt = end;

    const dates: Date[] = [];

    for (let date = firstDay; date < end; date = this.addDays(date, 1)) {
      dates.push(date);
    }

    const now = new Date();
    const screeningLength = (movie.duration + screeningBreakMinutes) * 60_000;
    const includePrimeTime = this.receivesPrimeTime(movie);
    const startTimes = primeTimeOnly
      ? [preferredPrimeTimeMinutes]
      : this.buildScreeningTimes(movie, includePrimeTime);
    const scheduledPrimeTimeDates = new Set<string>();
    if (primeTimeOnly) {
      const existingPrimeTimeScreenings = await em.find(Screening, {
        movie,
        startsAt: { $gte: now, $lt: end },
      });
      for (const screening of existingPrimeTimeScreenings) {
        const minutes = screening.startsAt.getHours() * 60 + screening.startsAt.getMinutes();
        if (this.isPrimeTime(minutes)) scheduledPrimeTimeDates.add(this.dateKey(screening.startsAt));
      }
    }
    const datesNeedingPrimeTime = new Set(dates
      .filter(date => date.getTime() > this.startOfDay(now).getTime() || now.getHours() * 60 + now.getMinutes() < primeTimeEndMinutes)
      .map(date => this.dateKey(date)));
    let created = 0;

    const random = this.createSeededRandom(this.hashString(`cinemas-v4-${movie.id}-${movie.seedKey ?? movie.title}`));
    const cinemaCount = primeTimeOnly
      ? buildings.length
      : this.seededInt(random, 1, buildings.length);
    const shuffledBuildings = [...buildings];

    for (let index = shuffledBuildings.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(random() * (index + 1));
      [shuffledBuildings[index], shuffledBuildings[swapIndex]] = [shuffledBuildings[swapIndex], shuffledBuildings[index]];
    }

    for (const [index, building] of shuffledBuildings.entries()) {
      if (primeTimeOnly && [...datesNeedingPrimeTime].every(dateKey => scheduledPrimeTimeDates.has(dateKey))) break;
      if (index >= cinemaCount && created > 0) break;

      const hallCount = Math.max(1, building.hallCount);
      const occupiedScreenings = await em.createQueryBuilder(Screening, 's')
        .select(['hallNumber', 'startsAt', raw('m.duration'), raw('s.movie_id as movie_id')])
        .join('s.movie', 'm')
        .where({ building, startsAt: { $lt: this.addDays(end, 1) } })
        .andWhere('timestampadd(minute, m.duration + ?, s.starts_at) > ?', [
          screeningBreakMinutes,
          this.addDays(firstDay, -1),
        ])
        .execute<{ hall_number: number; starts_at: Date | string; duration: number; movie_id: number }[]>('all', false);
      const occupiedByHall = new Map<number, OccupiedSlot[]>();
      const usedMovieHallsByDate = new Map<string, Set<number>>();
      for (const screening of occupiedScreenings) {
        const startsAt = new Date(screening.starts_at).getTime();
        const endsAt = startsAt + (screening.duration + screeningBreakMinutes) * 60_000;
        if (endsAt <= firstDay.getTime()) continue;

        const slots = occupiedByHall.get(screening.hall_number) ?? [];
        slots.push({ startsAt, endsAt });
        occupiedByHall.set(screening.hall_number, slots);

        if (screening.movie_id === movie.id) {
          const date = new Date(screening.starts_at);
          const dateKey = this.dateKey(date);
          const usedHalls = usedMovieHallsByDate.get(dateKey) ?? new Set<number>();
          usedHalls.add(screening.hall_number);
          usedMovieHallsByDate.set(dateKey, usedHalls);
        }
      }

      let hallIndex = movie.id + building.id;
      let previousScreeningCount: number | null = null;

      for (const date of dates) {
        const dateKey = this.dateKey(date);
        if (primeTimeOnly && scheduledPrimeTimeDates.has(dateKey)) continue;
        const usedHallsToday = new Set(usedMovieHallsByDate.get(dateKey) ?? []);
        const dailyRandom = this.createSeededRandom(this.hashString(`daily-screenings-v1-${movie.id}-${building.id}-${dateKey}`));
        const minDailyCount = Math.max(1, startTimes.length - 2);
        let dailyCount = primeTimeOnly ? 1 : this.seededInt(dailyRandom, minDailyCount, startTimes.length);

        if (!primeTimeOnly && previousScreeningCount === dailyCount && minDailyCount < startTimes.length) {
          dailyCount = minDailyCount + ((dailyCount - minDailyCount + 1) % (startTimes.length - minDailyCount + 1));
        }
        previousScreeningCount = dailyCount;

        const dailyStartTimes = [...startTimes];
        if (!primeTimeOnly) {
          for (let index = dailyStartTimes.length - 1; index > 0; index -= 1) {
            const swapIndex = Math.floor(dailyRandom() * (index + 1));
            [dailyStartTimes[index], dailyStartTimes[swapIndex]] = [dailyStartTimes[swapIndex], dailyStartTimes[index]];
          }
        }
        dailyStartTimes.length = dailyCount;
        if (includePrimeTime && !primeTimeOnly && !dailyStartTimes.some(minutes => this.isPrimeTime(minutes))) {
          const primeTimeOptions = startTimes.filter(minutes => this.isPrimeTime(minutes));
          const primeTimeIndex = this.seededInt(dailyRandom, 0, primeTimeOptions.length - 1);
          dailyStartTimes[dailyStartTimes.length - 1] = primeTimeOptions[primeTimeIndex];
        }

        for (const startMinutes of dailyStartTimes.sort((first, second) => first - second)) {
          let selectedHall: number | null = null;
          let selectedStart: Date | null = null;
          let fallbackHall: number | null = null;
          let fallbackStart: Date | null = null;
          const latestCandidateMinutes = includePrimeTime && this.isPrimeTime(startMinutes)
            ? primeTimeEndMinutes
            : lastStartMinutes;
          for (let candidateMinutes = startMinutes; candidateMinutes <= latestCandidateMinutes; candidateMinutes += 10) {
            const candidateStart = new Date(date);
            candidateStart.setHours(Math.floor(candidateMinutes / 60), candidateMinutes % 60, 0, 0);
            if (candidateStart <= now) continue;

            const startsAt = candidateStart.getTime();
            const endsAt = startsAt + screeningLength;
            const availableHalls: number[] = [];
            for (let offset = 0; offset < hallCount; offset += 1) {
              const candidateHall = ((hallIndex + offset) % hallCount) + 1;
              const hasConflict = occupiedByHall.get(candidateHall)?.some(
                slot => startsAt < slot.endsAt && slot.startsAt < endsAt,
              );

              if (!hasConflict) availableHalls.push(candidateHall);
            }

            const unusedHall = availableHalls.find(hall => !usedHallsToday.has(hall));
            if (unusedHall !== undefined) {
              selectedHall = unusedHall;
              selectedStart = candidateStart;
              break;
            }

            if (fallbackHall === null && availableHalls.length > 0) {
              fallbackHall = availableHalls[0];
              fallbackStart = candidateStart;
            }
          }

          if (selectedHall === null) {
            selectedHall = fallbackHall;
            selectedStart = fallbackStart;
          }

          if (selectedHall === null || selectedStart === null) continue;

          const hallNumber = selectedHall;
          const startsAt: Date = selectedStart;
          usedHallsToday.add(hallNumber);
          hallIndex = hallNumber;
          const screeningDateKey = [
            startsAt.getFullYear(),
            String(startsAt.getMinutes()).padStart(2, '0'),
            String(startsAt.getHours()).padStart(2, '0'),
            String(startsAt.getDate()).padStart(2, '0'),
            String(startsAt.getMonth() + 1).padStart(2, '0'),
          ].join('');
          const seedKey = `faker-screening-v7-${movie.id}-${building.id}-${hallNumber}-${screeningDateKey}`;
          const screeningRandom = this.createSeededRandom(this.hashString(seedKey));
          const ticketPrice = (900 + this.seededInt(screeningRandom, 0, 200)) / 100;
          const screening = em.create(Screening, {
            seedKey,
            movie,
            building,
            hallNumber,
            startsAt,
            language: this.languageForHall(hallNumber),
            ticketPrice,
          });

          em.persist(screening);
          const slots = occupiedByHall.get(hallNumber) ?? [];
          slots.push({ startsAt: startsAt.getTime(), endsAt: startsAt.getTime() + screeningLength });
          occupiedByHall.set(hallNumber, slots);
          if (this.isPrimeTime(startsAt.getHours() * 60 + startsAt.getMinutes())) {
            scheduledPrimeTimeDates.add(dateKey);
          }
          created++;
        }
      }
    }

    await em.flush();
    if (!primeTimeOnly && includePrimeTime) {
      return created + await this.appendScreenings(em, movie, buildings, start, end, true);
    }
    return created;
  }
}
