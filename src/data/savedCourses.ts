import type { Course, TravelCatalog } from "./types";
import type { AppStorage } from "../platform/storage";

export type SavedCourseRecord = {
  readonly courseId: string;
  readonly savedAt: string;
};

type SavedCourseRepositoryOptions = {
  readonly catalog: TravelCatalog;
  readonly storage: AppStorage;
  readonly storageKey: string;
  readonly createRecord?: (courseId: string) => SavedCourseRecord;
};

export type SavedCourseRepository = {
  readonly list: () => Promise<readonly Course[]>;
  readonly get: (courseId: string) => Promise<Course | undefined>;
  readonly save: (courseId: string) => Promise<readonly string[]>;
  readonly remove: (courseId: string) => Promise<readonly string[]>;
};

function isSavedCourseRecord(value: unknown): value is SavedCourseRecord {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  return (
    "courseId" in value &&
    "savedAt" in value &&
    typeof value.courseId === "string" &&
    typeof value.savedAt === "string"
  );
}

export function serializeSavedCourses(records: readonly SavedCourseRecord[]): string {
  return JSON.stringify(records);
}

export function readSavedCourseIds(
  serialized: string | null,
  catalog: Pick<TravelCatalog, "courses">,
): readonly string[] {
  if (serialized === null) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(serialized);
    const validCourseIds = new Set(catalog.courses.map(course => course.id));

    if (Array.isArray(parsed)) {
      return parsed
        .filter(isSavedCourseRecord)
        .map(record => record.courseId)
        .filter(courseId => validCourseIds.has(courseId));
    }

    return [];
  } catch (error) {
    if (error instanceof SyntaxError) {
      return [];
    }
    throw error;
  }
}

export function createSavedCourseRecord(courseId: string): SavedCourseRecord {
  return {
    courseId,
    savedAt: new Date().toISOString(),
  };
}

export function createSavedCourseRepository({
  catalog,
  storage,
  storageKey,
  createRecord = createSavedCourseRecord,
}: SavedCourseRepositoryOptions): SavedCourseRepository {
  let mutationQueue: Promise<void> = Promise.resolve();

  async function readIds(): Promise<readonly string[]> {
    return readSavedCourseIds(await storage.getItem(storageKey), catalog);
  }

  function findCourses(courseIds: readonly string[]): readonly Course[] {
    return courseIds.flatMap(courseId => {
      const course = catalog.courses.find(item => item.id === courseId);
      return course === undefined ? [] : [course];
    });
  }

  async function writeIds(courseIds: readonly string[]): Promise<readonly string[]> {
    await storage.setItem(storageKey, serializeSavedCourses(courseIds.map(createRecord)));
    return courseIds;
  }

  function enqueueMutation(
    operation: () => Promise<readonly string[]>,
  ): Promise<readonly string[]> {
    const pendingMutation = mutationQueue.then(operation, operation);
    mutationQueue = pendingMutation.then(
      () => undefined,
      () => undefined,
    );
    return pendingMutation;
  }

  async function list(): Promise<readonly Course[]> {
    return findCourses(await readIds());
  }

  return {
    list,
    async get(courseId) {
      return (await list()).find(course => course.id === courseId);
    },
    async save(courseId) {
      return enqueueMutation(async () => {
        const ids = await readIds();
        if (ids.includes(courseId)) {
          return ids;
        }

        return writeIds([...ids, courseId]);
      });
    },
    async remove(courseId) {
      return enqueueMutation(async () =>
        writeIds((await readIds()).filter(savedId => savedId !== courseId)),
      );
    },
  };
}
