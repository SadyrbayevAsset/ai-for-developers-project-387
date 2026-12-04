import type { FastifyInstance } from 'fastify';
import { bookings, meetingTypes } from '../store.js';
import type { Booking } from '../types.js';

const MAX_TOPIC_LENGTH = 200;

function generateId(): string {
  return Math.random().toString(36).slice(2);
}

function overlaps(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): boolean {
  return aStart < bEnd && bStart < aEnd;
}

type NormalizedTopic = { ok: true; topic?: string } | { ok: false; error: string };

function normalizeTopic(topic: unknown): NormalizedTopic {
  if (topic === undefined) return { ok: true };
  if (typeof topic !== 'string') return { ok: false, error: 'topic must be a string' };

  // The 200-character limit applies to the trimmed value, not the raw input.
  const trimmed = topic.trim();
  if (trimmed.length > MAX_TOPIC_LENGTH) {
    return {
      ok: false,
      error: `topic must be at most ${MAX_TOPIC_LENGTH} characters`,
    };
  }

  return trimmed ? { ok: true, topic: trimmed } : { ok: true };
}

export async function bookingRoutes(app: FastifyInstance) {
  app.get('/', async () =>
    bookings.slice().sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())
  );

  app.post<{ Body: Omit<Booking, 'id' | 'end' | 'topic'> & { topic?: unknown } }>(
    '/',
    async (request, reply) => {
      const { meetingTypeId, start, guestName, guestEmail, topic } = request.body;

      const meetingType = meetingTypes.find((mt) => mt.id === meetingTypeId);
      if (!meetingType) {
        return reply.status(400).send({ error: 'meeting type not found' });
      }

      if (!guestName || typeof guestName !== 'string') {
        return reply.status(400).send({ error: 'guestName is required' });
      }
      if (!guestEmail || typeof guestEmail !== 'string') {
        return reply.status(400).send({ error: 'guestEmail is required' });
      }

      const bookingStart = new Date(start);
      if (Number.isNaN(bookingStart.getTime())) {
        return reply.status(400).send({ error: 'invalid start time' });
      }

      const bookingEnd = new Date(bookingStart.getTime() + meetingType.durationMinutes * 60_000);

      const normalizedTopic = normalizeTopic(topic);
      if (!normalizedTopic.ok) {
        return reply.status(400).send({ error: normalizedTopic.error });
      }

      const hasConflict = bookings.some((existing) => {
        const existingStart = new Date(existing.start);
        const existingEnd = new Date(existing.end);
        return overlaps(bookingStart, bookingEnd, existingStart, existingEnd);
      });

      if (hasConflict) {
        return reply.status(409).send({
          code: 'BOOKING_CONFLICT',
          message: 'Selected time slot overlaps with an existing booking',
        });
      }

      const booking: Booking = {
        id: generateId(),
        meetingTypeId,
        start: bookingStart.toISOString(),
        end: bookingEnd.toISOString(),
        guestName,
        guestEmail,
      };
      if (normalizedTopic.topic) {
        booking.topic = normalizedTopic.topic;
      }

      bookings.push(booking);
      return reply.status(201).send(booking);
    }
  );
}
