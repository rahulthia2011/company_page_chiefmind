import assert from 'node:assert/strict'
import test from 'node:test'
import worker from '../src/index.ts'

const payload = {
  title: 'Mx',
  firstName: 'Test',
  lastName: 'Example',
  email: 'test@example.com',
  industry: 'Testing',
  dataDescription: 'Temperature readings',
  businessOutcome: 'Detect anomalies',
}

function createEnvironment(maxBytes = 16384) {
  const writes = []
  return {
    writes,
    env: {
      ALLOWED_ORIGINS: 'https://chiefmind.io',
      MAX_BODY_BYTES: String(maxBytes),
      RATE_LIMITER: { async limit() { return { success: true } } },
      DB: {
        prepare() {
          return {
            bind(...values) {
              return {
                async run() {
                  writes.push(values)
                },
              }
            },
          }
        },
      },
    },
  }
}

function request(body) {
  return new Request('https://chiefmind.io/intake', {
    method: 'POST',
    headers: {
      Origin: 'https://chiefmind.io',
      'Content-Type': 'application/json',
    },
    body,
    duplex: 'half',
  })
}

const context = { waitUntil() {} }

test('rejects UTF-8 bodies whose bytes exceed the limit even when character count fits', async () => {
  const body = JSON.stringify({
    ...payload,
    dataDescription: '\u754c'.repeat(3500),
    businessOutcome: '\u754c'.repeat(3500),
  })
  const { env, writes } = createEnvironment()
  assert.ok(body.length < Number(env.MAX_BODY_BYTES))
  assert.ok(new TextEncoder().encode(body).byteLength > Number(env.MAX_BODY_BYTES))

  const response = await worker.fetch(request(body), env, context)

  assert.equal(response.status, 413)
  assert.deepEqual(await response.json(), { error: 'Payload too large' })
  assert.equal(writes.length, 0)
})

test('cancels a chunked body immediately after it crosses the limit', async () => {
  const limit = 16384
  const bytes = new TextEncoder().encode(JSON.stringify({
    ...payload,
    dataDescription: '\u754c'.repeat(3500),
    businessOutcome: '\u754c'.repeat(3500),
  }))
  const chunks = [
    bytes.slice(0, limit),
    bytes.slice(limit, limit + 1),
    bytes.slice(limit + 1),
  ]
  let pulls = 0
  let cancelled = false
  const body = new ReadableStream({
    pull(controller) {
      if (pulls < chunks.length) {
        controller.enqueue(chunks[pulls++])
      } else {
        controller.close()
      }
    },
    cancel() {
      cancelled = true
    },
  }, { highWaterMark: 0 })
  const { env, writes } = createEnvironment(limit)
  const incoming = request(body)
  assert.equal(incoming.headers.has('Content-Length'), false)

  const response = await worker.fetch(incoming, env, context)

  assert.equal(response.status, 413)
  assert.equal(pulls, 2)
  assert.equal(cancelled, true)
  assert.equal(body.locked, false)
  assert.equal(writes.length, 0)
})

test('accepts a body exactly at the byte limit with UTF-8 split between chunks', async () => {
  const dataDescription = 'Temperature \u754c readings'
  const bytes = new TextEncoder().encode(JSON.stringify({ ...payload, dataDescription }))
  const split = bytes.findIndex(byte => byte > 127) + 1
  const body = new ReadableStream({
    start(controller) {
      controller.enqueue(bytes.slice(0, split))
      controller.enqueue(bytes.slice(split))
      controller.close()
    },
  })
  const { env, writes } = createEnvironment(bytes.byteLength)

  const response = await worker.fetch(request(body), env, context)

  assert.equal(response.status, 201)
  assert.equal(writes.length, 1)
  assert.equal(writes[0][6], dataDescription)
  assert.equal(body.locked, false)
})
