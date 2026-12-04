import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildServer } from '../src/server.js';
import { bookings, meetingTypes } from '../src/store.js';

describe('bookings', () => {
  let app: FastifyInstance;

  beforeEach(async () => {
    app = buildServer();
    await app.ready();
  });

  afterEach(async () => {
    await app.close();
    meetingTypes.length = 0;
    bookings.length = 0;
  });

  async function createMeetingType(durationMinutes: number) {
    const response = await app.inject({
      method: 'POST',
      url: '/meeting-types',
      payload: {
        name: 'Test',
        description: 'Test',
        durationMinutes,
      },
    });
    return response.json<{ id: string }>();
  }

  it('creates a booking for a free slot', async () => {
    const { id } = await createMeetingType(60);

    const response = await app.inject({
      method: 'POST',
      url: '/bookings',
      payload: {
        meetingTypeId: id,
        start: '2026-12-01T10:00:00.000Z',
        guestName: 'Alice',
        guestEmail: 'alice@example.com',
      },
    });

    expect(response.statusCode).toBe(201);
    const body = response.json<{
      id: string;
      meetingTypeId: string;
      start: string;
      end: string;
      guestName: string;
      guestEmail: string;
    }>();
    expect(body.meetingTypeId).toBe(id);
    expect(body.start).toBe('2026-12-01T10:00:00.000Z');
    expect(body.end).toBe('2026-12-01T11:00:00.000Z');
    expect(body.guestName).toBe('Alice');
  });

  it('returns 409 when booking the same time for the same type', async () => {
    const { id } = await createMeetingType(60);

    await app.inject({
      method: 'POST',
      url: '/bookings',
      payload: {
        meetingTypeId: id,
        start: '2026-12-01T10:00:00.000Z',
        guestName: 'Alice',
        guestEmail: 'alice@example.com',
      },
    });

    const response = await app.inject({
      method: 'POST',
      url: '/bookings',
      payload: {
        meetingTypeId: id,
        start: '2026-12-01T10:00:00.000Z',
        guestName: 'Bob',
        guestEmail: 'bob@example.com',
      },
    });

    expect(response.statusCode).toBe(409);
    const body = response.json<{ code: string; message: string }>();
    expect(body.code).toBe('BOOKING_CONFLICT');
  });

  it('returns 409 when booking the same time for a different type', async () => {
    const typeA = await createMeetingType(60);
    const typeB = await createMeetingType(30);

    await app.inject({
      method: 'POST',
      url: '/bookings',
      payload: {
        meetingTypeId: typeA.id,
        start: '2026-12-01T10:00:00.000Z',
        guestName: 'Alice',
        guestEmail: 'alice@example.com',
      },
    });

    const response = await app.inject({
      method: 'POST',
      url: '/bookings',
      payload: {
        meetingTypeId: typeB.id,
        start: '2026-12-01T10:00:00.000Z',
        guestName: 'Bob',
        guestEmail: 'bob@example.com',
      },
    });

    expect(response.statusCode).toBe(409);
  });

  it('returns 409 for partial overlap with different durations', async () => {
    const longType = await createMeetingType(60);
    const shortType = await createMeetingType(30);

    await app.inject({
      method: 'POST',
      url: '/bookings',
      payload: {
        meetingTypeId: longType.id,
        start: '2026-12-01T10:00:00.000Z',
        guestName: 'Alice',
        guestEmail: 'alice@example.com',
      },
    });

    const response = await app.inject({
      method: 'POST',
      url: '/bookings',
      payload: {
        meetingTypeId: shortType.id,
        start: '2026-12-01T10:30:00.000Z',
        guestName: 'Bob',
        guestEmail: 'bob@example.com',
      },
    });

    expect(response.statusCode).toBe(409);
  });

  it('creates a booking with a trimmed topic', async () => {
    const { id } = await createMeetingType(60);

    const response = await app.inject({
      method: 'POST',
      url: '/bookings',
      payload: {
        meetingTypeId: id,
        start: '2026-12-01T10:00:00.000Z',
        guestName: 'Alice',
        guestEmail: 'alice@example.com',
        topic: '  Подготовка к собеседованию  ',
      },
    });

    expect(response.statusCode).toBe(201);
    const body = response.json<{ topic?: string }>();
    expect(body.topic).toBe('Подготовка к собеседованию');
  });

  it('treats a whitespace-only topic as absent', async () => {
    const { id } = await createMeetingType(60);

    const response = await app.inject({
      method: 'POST',
      url: '/bookings',
      payload: {
        meetingTypeId: id,
        start: '2026-12-01T10:00:00.000Z',
        guestName: 'Alice',
        guestEmail: 'alice@example.com',
        topic: '   \t  ',
      },
    });

    expect(response.statusCode).toBe(201);
    const body = response.json<{ id: string; topic?: string }>();
    expect(body).not.toHaveProperty('topic');
    expect(bookings.find((booking) => booking.id === body.id)).not.toHaveProperty('topic');
  });

  it('creates a booking without a topic and omits the field', async () => {
    const { id } = await createMeetingType(60);

    const response = await app.inject({
      method: 'POST',
      url: '/bookings',
      payload: {
        meetingTypeId: id,
        start: '2026-12-01T10:00:00.000Z',
        guestName: 'Alice',
        guestEmail: 'alice@example.com',
      },
    });

    expect(response.statusCode).toBe(201);
    const body = response.json<{ topic?: string }>();
    expect(body).not.toHaveProperty('topic');
  });

  it('accepts a topic of exactly 200 characters after trimming', async () => {
    const { id } = await createMeetingType(60);
    const topic = 'a'.repeat(200);

    const response = await app.inject({
      method: 'POST',
      url: '/bookings',
      payload: {
        meetingTypeId: id,
        start: '2026-12-01T10:00:00.000Z',
        guestName: 'Alice',
        guestEmail: 'alice@example.com',
        topic: `  ${topic}  `,
      },
    });

    expect(response.statusCode).toBe(201);
    const body = response.json<{ topic?: string }>();
    expect(body.topic).toBe(topic);
    expect(body.topic).toHaveLength(200);
  });

  it('rejects a topic longer than 200 characters after trimming', async () => {
    const { id } = await createMeetingType(60);

    const response = await app.inject({
      method: 'POST',
      url: '/bookings',
      payload: {
        meetingTypeId: id,
        start: '2026-12-01T10:00:00.000Z',
        guestName: 'Alice',
        guestEmail: 'alice@example.com',
        topic: `  ${'a'.repeat(201)}  `,
      },
    });

    expect(response.statusCode).toBe(400);
  });

  it('rejects a non-string topic', async () => {
    const { id } = await createMeetingType(60);

    const response = await app.inject({
      method: 'POST',
      url: '/bookings',
      payload: {
        meetingTypeId: id,
        start: '2026-12-01T10:00:00.000Z',
        guestName: 'Alice',
        guestEmail: 'alice@example.com',
        topic: 123,
      },
    });

    expect(response.statusCode).toBe(400);
  });

  it.each([
    ['a non-string topic', 123],
    ['a topic longer than 200 characters after trimming', `  ${'a'.repeat(201)}  `],
  ])(
    'returns 400 instead of 409 for a conflicting slot with %s',
    async (_label, topic) => {
      const { id } = await createMeetingType(60);

      await app.inject({
        method: 'POST',
        url: '/bookings',
        payload: {
          meetingTypeId: id,
          start: '2026-12-01T10:00:00.000Z',
          guestName: 'Alice',
          guestEmail: 'alice@example.com',
        },
      });

      const response = await app.inject({
        method: 'POST',
        url: '/bookings',
        payload: {
          meetingTypeId: id,
          start: '2026-12-01T10:00:00.000Z',
          guestName: 'Bob',
          guestEmail: 'bob@example.com',
          topic,
        },
      });

      expect(response.statusCode).toBe(400);
    }
  );

  it('lists topics only for bookings that have them', async () => {
    const { id } = await createMeetingType(30);

    await app.inject({
      method: 'POST',
      url: '/bookings',
      payload: {
        meetingTypeId: id,
        start: '2026-12-01T10:00:00.000Z',
        guestName: 'Alice',
        guestEmail: 'alice@example.com',
        topic: 'Обсудить проект',
      },
    });
    await app.inject({
      method: 'POST',
      url: '/bookings',
      payload: {
        meetingTypeId: id,
        start: '2026-12-01T11:00:00.000Z',
        guestName: 'Bob',
        guestEmail: 'bob@example.com',
      },
    });

    const response = await app.inject({ method: 'GET', url: '/bookings' });

    expect(response.statusCode).toBe(200);
    const body = response.json<Array<{ guestName: string; topic?: string }>>();
    expect(body.find((booking) => booking.guestName === 'Alice')?.topic).toBe('Обсудить проект');
    expect(body.find((booking) => booking.guestName === 'Bob')).not.toHaveProperty('topic');
  });
});
