# Rhythm gift format, version 1

A small, open format for sending a gift or a note from one companion app to another,
for example from one person's Rhythm to their partner's own (customised) version.

Design goals:

- **Self-contained**: a gift carries everything needed to show it. The receiving app never looks
  anything up in its own item list, so both apps can have completely different items.
- **No server**: the whole message travels inside a link, in the part after `#`,
  which browsers never send to a web server.
- **Safe**: only plain text, emoji and colour codes. No HTML, pictures or scripts.
- **Forgiving**: apps ignore fields they don't know, so each app can add its own extras.

The words MUST, SHOULD and MAY are used as in RFC 2119.

## 1. The message

A message is one JSON object, encoded as UTF-8.

```json
{
  "fmt": "rhythm-gift",
  "v": 1,
  "id": "k3x9q2m7a1",
  "kind": "gift",
  "sent": "2026-12-14T20:15:00Z",
  "from": { "name": "Bo", "colours": ["#2f6fd6", "#5bcefa"] },
  "note": "Proud of you today",
  "item": { "emoji": "🎐", "name": "Glass wind chime", "story": "It rang when I thought of you.", "colour": "#bfe3f5" }
}
```

| Field | Required | Type and limits | Meaning |
|---|---|---|---|
| `fmt` | yes | the exact string `"rhythm-gift"` | Marks the message as this format. |
| `v` | yes | integer, `1` | Format version (see section 6). |
| `id` | yes | 6–40 characters from `A–Z a–z 0–9 _ -` | Random id chosen by the sender. Receivers use it to ignore duplicates. |
| `kind` | yes | `"gift"` or `"note"` | A gift carries an item; a note is words only. |
| `sent` | no | ISO 8601 date-time in UTC, like `2026-12-14T20:15:00Z` | When it was sent. |
| `from.name` | no | text, at most 24 characters | The sender's (or their companion's) name. |
| `from.colours` | no | 1–4 colours, each `#rrggbb` | The sender's companion colours: a simple fallback for drawing a visitor. |
| `from.look` | no | object, see section 3 | How the sender's companion looks, for drawing a visitor. |
| `visit` | no | `true` | The sender's companion comes along for a visit (see section 3). |
| `note` | no | text, at most 280 characters, may contain line breaks | Personal words. |
| `card.emoji` | no | text, at most 8 characters (one emoji is best) | For notes: the picture of the card, like `❤️`. |
| `card.title` | no | text, at most 40 characters | For notes: the card's title, like `So proud of you`. |
| `card.colours` | no | 1–2 colours, each `#rrggbb` | For notes: the card's background, drawn as a gradient from the first to the second. |
| `item.emoji` | for gifts | text, at most 8 characters (one emoji is best) | What the gift looks like. |
| `item.name` | for gifts | text, at most 40 characters | The gift's name. |
| `item.story` | no | text, at most 200 characters | A line about the gift. |
| `item.colour` | no | `#rrggbb` | A background colour to show the gift on. |
| `reply_to` | no | an `id` as above | The message this one answers. |

Lengths are counted in Unicode code points, not bytes.

A `gift` MUST have `item.emoji` and `item.name`. A `note` SHOULD have `note` or `card`.

## 2. Packing it into a link

1. Write the message as compact JSON (no extra spaces).
2. Encode the UTF-8 bytes as **base64url** (RFC 4648 §5: `-` and `_` instead of `+` and `/`), without `=` padding.
3. Put it in the fragment of any link as `gift=<payload>`. Other fragment values MAY come before or after it, separated by `&`.

```
https://example.github.io/rhythm/gift/#gift=eyJmbXQiOiJyaHl0aG0tZ2lmdCIsInYiOjEs...
```

The packed payload MUST NOT be longer than 4,500 characters. A message within the limits above
always fits, even when every character is an emoji.

The link SHOULD point to a page that shows the gift to anyone, also without the app (see section 5).

### Sharing text

Senders SHOULD share a short line of text with the link, so the message reads well in any chat app:

```
🎁 A little gift from Bo: Glass wind chime 🎐
https://example.github.io/rhythm/gift/#gift=eyJmbXQiOi...
```

## 3. Visits

A message MAY bring the sender's companion along for a visit, so the receiver's companion has company for the day.

```json
{
  "fmt": "rhythm-gift", "v": 1, "id": "w8f2k1q9zz", "kind": "note",
  "from": {
    "name": "Bo",
    "colours": ["#5bcefa", "#d52d00", "#ff9a56", "#d362a4"],
    "look": {
      "shape": "onigiri",
      "body": "#fffdf7",
      "trim": "#5bcefa",
      "stripes": ["#5bcefa", "#f5a9b8", "#ffffff", "#f5a9b8", "#5bcefa"],
      "dots": ["#d52d00", "#ff9a56", "#d362a4", "#a30262"]
    }
  },
  "card": { "emoji": "🚶", "title": "Walk together tonight?", "colours": ["#3fbf7f", "#2f6fd6"] },
  "visit": true
}
```

| Field | Type and limits | Meaning |
|---|---|---|
| `look.shape` | text, at most 16 characters | What kind of creature it is, like `onigiri`. A hint only. |
| `look.body` | `#rrggbb` | The main colour (for an onigiri: the rice). |
| `look.trim` | `#rrggbb` | The second colour (for an onigiri: the nori). |
| `look.stripes` | 1–6 colours, each `#rrggbb` | Bands drawn top to bottom on the trim, like a flag. |
| `look.dots` | 1–6 colours, each `#rrggbb` | Little sprinkles on the body. |

Every field of `look` is optional. Receivers:

- SHOULD draw the visitor in its own look, using whatever of `look` they can show.
  An app with a different kind of companion draws its own kind in these colours, whatever `shape` says.
- Without a `look`, SHOULD use `from.colours`: the first colour as the trim, all of them as dots.
- SHOULD show the visitor only for the day the message arrives, and only the first time a message `id` is received.
- MUST NOT let a visit change the receiver's own companion, items or progress.

Senders SHOULD send both `look` and `from.colours`, so simpler apps can still draw something.

## 4. Receiving

A receiving app MUST find the payload anywhere in a piece of text, so it can read the whole
chat message, whoever's website the link points to. Use this pattern, and take the first match:

```
[#&]gift=([A-Za-z0-9_-]{16,4500})
```

Then decode and check the message:

1. Decode base64url to bytes, then the bytes as UTF-8, then parse the JSON. If any step fails, stop.
2. `fmt` MUST be `"rhythm-gift"` and `v` MUST be `1`; otherwise stop and tell the person
   the gift needs a newer version of the app.
3. `id` and `kind` MUST be valid; a gift MUST have `item.emoji` and `item.name`.
4. For every text field: remove control characters (except line breaks in `note`), trim spaces,
   and cut it to its limit. Drop colours that don't match `#rrggbb`. Drop fields you don't know.
5. If a message with the same `id` was already received, show it again but don't store it twice.

Receivers MUST show text as plain text (never as HTML) and MUST NOT load anything from the
internet because of a message.

A received gift SHOULD be kept in its own place, like a "Gifts" shelf. It MUST NOT change the
receiver's own items, levels or progress.

### Ways in

An app SHOULD offer both:

- **Paste**: a "Paste a gift" button that reads text from the clipboard (with the person's
  permission) or lets them paste it into a text box. This works everywhere, including iPhone.
- **Share to the app**: an installed web app can register as a share target in its manifest
  (`share_target` with `text` and `url`), so on Android the chat message can be shared straight
  to the app. The app then reads the payload from the shared text and url.

An app MAY also read `#gift=` from its own address when it is opened through a gift link.

## 5. The page behind the link

The page the link points to SHOULD show the gift (emoji, name, story, note and sender) to anyone
who opens it, and offer "Open in my app" or "Copy this gift" so the person can paste it into
their own app. It reads only the fragment, so the web server never sees the gift.

## 6. Versions

- Adding a new optional field does **not** change `v`. Receivers ignore fields they don't know.
- Only a change that older apps would misread raises `v`. Receivers MUST NOT guess at a
  version they don't know.

## 7. Privacy and trust

- The gift travels only inside the link and the chat it is sent in.
- Anyone who has a link can make a similar one, so a gift is a friendly message, not proof of
  who sent it. Apps MUST NOT unlock anything that matters because of a gift.

## 8. Reference code (JavaScript)

```js
const toB64url = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64url = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));

function packGift(msg, pageUrl) {
  return `${pageUrl}#gift=${toB64url(JSON.stringify(msg))}`;
}

const cut = (s, n) => [...String(s ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').trim()].slice(0, n).join('');
const hex = c => /^#[0-9a-f]{6}$/i.test(c) ? c : null;
const hexes = (a, n) => (Array.isArray(a) ? a : []).map(hex).filter(Boolean).slice(0, n);
const readLook = l => l && typeof l === 'object' ? { shape: cut(l.shape, 16), body: hex(l.body), trim: hex(l.trim), stripes: hexes(l.stripes, 6), dots: hexes(l.dots, 6) } : null;

function readGift(text) {
  const m = /[#&]gift=([A-Za-z0-9_-]{16,4500})/.exec(String(text)); if (!m) return null;
  let o; try { o = JSON.parse(fromB64url(m[1])); } catch (_) { return null; }
  if (!o || o.fmt !== 'rhythm-gift') return null;
  if (o.v !== 1) return { error: 'newer-version' };
  if (!/^[A-Za-z0-9_-]{6,40}$/.test(o.id) || !['gift', 'note'].includes(o.kind)) return null;
  const out = { fmt: 'rhythm-gift', v: 1, id: o.id, kind: o.kind };
  if (typeof o.sent === 'string' && !isNaN(Date.parse(o.sent))) out.sent = o.sent;
  if (o.from) out.from = { name: cut(o.from.name, 24), colours: hexes(o.from.colours, 4), look: readLook(o.from.look) };
  if (o.visit === true) out.visit = true;
  if (o.note) out.note = [...String(o.note).replace(/\r/g, '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').trim()].slice(0, 280).join('');
  if (o.card) out.card = { emoji: cut(o.card.emoji, 8), title: cut(o.card.title, 40), colours: hexes(o.card.colours, 2) };
  if (o.item) out.item = { emoji: cut(o.item.emoji, 8), name: cut(o.item.name, 40), story: cut(o.item.story, 200), colour: hex(o.item.colour) };
  if (/^[A-Za-z0-9_-]{6,40}$/.test(o.reply_to)) out.reply_to = o.reply_to;
  if (out.kind === 'gift' && !(out.item && out.item.emoji && out.item.name)) return null;
  return out;
}
```
