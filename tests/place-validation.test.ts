import { describe, expect, it } from 'vitest';
import { objectIdSchema } from '@/lib/validations/common';
import {
  createPlaceSchema,
  updatePlaceSchema,
} from '@/features/trip-places/validations/place';

function validPayload() {
  return {
    name: 'Prem Mandir',
    description: 'A large temple complex.',
    category: 'Temple',
    address: 'Vrindavan, Uttar Pradesh',
    imageUrl: 'https://example.com/prem-mandir.jpg',
    latitude: 27.582,
    longitude: 77.7,
    timezone: 'Asia/Kolkata',
    openingHours: [
      {
        dayOfWeek: 1,
        isClosed: false,
        openTime: '08:30',
        closeTime: '20:00',
      },
      {
        dayOfWeek: 2,
        isClosed: true,
        openTime: '',
        closeTime: '',
      },
    ],
  };
}

describe('createPlaceSchema', () => {
  it('accepts a valid place payload', () => {
    const result = createPlaceSchema.safeParse(validPayload());

    expect(result.success).toBe(true);

    if (result.success) {
      expect(result.data.latitude).toBe(27.582);
      expect(result.data.longitude).toBe(77.7);
      expect(result.data.openingHours).toHaveLength(2);
    }
  });

  it('accepts numeric strings from form inputs', () => {
    const result = createPlaceSchema.safeParse({
      ...validPayload(),
      latitude: '27.582',
      longitude: '77.7',
    });

    expect(result.success).toBe(true);

    if (result.success) {
      expect(result.data.latitude).toBe(27.582);
      expect(result.data.longitude).toBe(77.7);
    }
  });

  it('rejects a missing location name', () => {
    const result = createPlaceSchema.safeParse({
      ...validPayload(),
      name: '   ',
    });

    expect(result.success).toBe(false);
  });

  it('rejects a missing latitude or longitude', () => {
    expect(
      createPlaceSchema.safeParse({ ...validPayload(), latitude: '' }).success
    ).toBe(false);
    expect(
      createPlaceSchema.safeParse({ ...validPayload(), longitude: '' }).success
    ).toBe(false);
  });

  it('rejects out-of-range coordinates', () => {
    expect(
      createPlaceSchema.safeParse({ ...validPayload(), latitude: 90.01 }).success
    ).toBe(false);
    expect(
      createPlaceSchema.safeParse({ ...validPayload(), latitude: -90.01 }).success
    ).toBe(false);
    expect(
      createPlaceSchema.safeParse({ ...validPayload(), longitude: 180.01 }).success
    ).toBe(false);
    expect(
      createPlaceSchema.safeParse({ ...validPayload(), longitude: -180.01 }).success
    ).toBe(false);
  });

  it('rejects non-numeric coordinates', () => {
    expect(
      createPlaceSchema.safeParse({ ...validPayload(), latitude: 'north' }).success
    ).toBe(false);
    expect(
      createPlaceSchema.safeParse({ ...validPayload(), longitude: 'east' }).success
    ).toBe(false);
  });

  it('rejects an invalid image URL', () => {
    expect(
      createPlaceSchema.safeParse({
        ...validPayload(),
        imageUrl: 'not-a-url',
      }).success
    ).toBe(false);
    expect(
      createPlaceSchema.safeParse({
        ...validPayload(),
        imageUrl: 'ftp://example.com/image.jpg',
      }).success
    ).toBe(false);
  });

  it('allows an empty image URL', () => {
    expect(
      createPlaceSchema.safeParse({ ...validPayload(), imageUrl: '' }).success
    ).toBe(true);
  });

  it('rejects invalid opening and closing times', () => {
    const invalidOpen = validPayload();
    invalidOpen.openingHours[0].openTime = '8:30';

    const invalidClose = validPayload();
    invalidClose.openingHours[0].closeTime = '24:00';

    expect(createPlaceSchema.safeParse(invalidOpen).success).toBe(false);
    expect(createPlaceSchema.safeParse(invalidClose).success).toBe(false);
  });

  it('rejects open days without times', () => {
    const payload = validPayload();
    payload.openingHours[0].openTime = '';
    payload.openingHours[0].closeTime = '';

    const result = createPlaceSchema.safeParse(payload);

    expect(result.success).toBe(false);

    if (!result.success) {
      const paths = result.error.issues.map((issue) => issue.path.join('.'));
      expect(paths).toContain('openingHours.0.openTime');
      expect(paths).toContain('openingHours.0.closeTime');
    }
  });

  it('accepts closed days without opening or closing times', () => {
    const payload = validPayload();
    payload.openingHours = [
      {
        dayOfWeek: 3,
        isClosed: true,
        openTime: '',
        closeTime: '',
      },
    ];

    expect(createPlaceSchema.safeParse(payload).success).toBe(true);
  });

  it('rejects duplicate weekday entries', () => {
    const payload = validPayload();
    payload.openingHours.push({
      dayOfWeek: 1,
      isClosed: true,
      openTime: '',
      closeTime: '',
    });

    const result = createPlaceSchema.safeParse(payload);

    expect(result.success).toBe(false);

    if (!result.success) {
      expect(
        result.error.issues.some((issue) =>
          issue.message.includes('once')
        )
      ).toBe(true);
    }
  });

  it('rejects an invalid timezone', () => {
    expect(
      createPlaceSchema.safeParse({
        ...validPayload(),
        timezone: 'Mars/Olympus_Mons',
      }).success
    ).toBe(false);
    expect(
      createPlaceSchema.safeParse({ ...validPayload(), timezone: '' }).success
    ).toBe(false);
  });

  it('accepts a valid IANA timezone different from the default example', () => {
    expect(
      createPlaceSchema.safeParse({
        ...validPayload(),
        timezone: 'America/New_York',
      }).success
    ).toBe(true);
  });

  it('rejects more than seven schedule entries', () => {
    const payload = validPayload();
    payload.openingHours = Array.from({ length: 8 }, (_, index) => ({
      dayOfWeek: index % 7,
      isClosed: true,
      openTime: '',
      closeTime: '',
    }));

    expect(createPlaceSchema.safeParse(payload).success).toBe(false);
  });

  it('rejects an invalid day of week', () => {
    const payload = validPayload();
    payload.openingHours[0].dayOfWeek = 7;

    expect(createPlaceSchema.safeParse(payload).success).toBe(false);
  });
});

describe('updatePlaceSchema', () => {
  it('uses the same validation rules as create', () => {
    expect(updatePlaceSchema.safeParse(validPayload()).success).toBe(true);
    expect(
      updatePlaceSchema.safeParse({ ...validPayload(), name: '' }).success
    ).toBe(false);
  });
});

describe('objectIdSchema', () => {
  it('accepts a 24-character hex id', () => {
    expect(objectIdSchema.safeParse('64b7f9c2a1b2c3d4e5f60718').success).toBe(
      true
    );
  });

  it('rejects malformed ids', () => {
    expect(objectIdSchema.safeParse('not-an-id').success).toBe(false);
    expect(objectIdSchema.safeParse('64b7f9c2a1b2c3d4e5f6071').success).toBe(
      false
    );
    expect(objectIdSchema.safeParse('').success).toBe(false);
  });
});
