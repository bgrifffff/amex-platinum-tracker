# Hosting the Plaid bridge

The app reads your statement through a small Express server (`server/`). On a laptop it
runs at `localhost:5274`, which a phone can't reach: on a phone, `localhost` is the phone.
Hosting the bridge is what lets the packaged iOS app sync.

## What has to be true before it goes anywhere public

Every route reads or changes a real Amex statement, and `GET /api/transactions` returns the
whole history. CORS doesn't protect any of it: CORS is a rule browsers follow, and `curl`
isn't a browser. So the bridge takes a shared secret, `BRIDGE_TOKEN`, and refuses to start
on a public address without one. The app sends it back as a bearer token.

Generate one and keep it somewhere you can paste from:

```bash
openssl rand -base64 32
```

## Deploying to Fly

Fly is the recommendation because the bridge needs a disk that survives a redeploy. The
Plaid access token lives in `/data`; without a volume, every deploy would ask you to link
American Express again and burn another Plaid Item.

Install the CLI and sign in:

```bash
brew install flyctl
```

```bash
fly auth login
```

Create the app from the committed `fly.toml`, without deploying yet:

```bash
fly launch --copy-config --no-deploy
```

Create the volume it mounts at `/data`:

```bash
fly volumes create benefits_data --size 1
```

Set the secrets. These never go in the repo, and `fly.toml` holds none of them:

```bash
fly secrets set PLAID_CLIENT_ID=... PLAID_SECRET=... BRIDGE_TOKEN=...
```

Deploy:

```bash
fly deploy
```

Check that it answers, and that it refuses anyone without the code:

```bash
curl -s https://<your-app>.fly.dev/api/health && curl -s -o /dev/null -w '%{http_code}\n' https://<your-app>.fly.dev/api/status
```

The first should print `{"ok":true}`, the second `401`.

## Pointing the app at it

In the app: the gear, then **Amex connection**, then **Where the bridge lives**. Put in
`https://<your-app>.fly.dev` and the access code. The app stores both on the device rather
than in the build, because a build is a file that can be copied off a phone.

Leave the address empty to go back to the server on this machine.

## What this does not do yet

The bridge holds one Plaid item: yours. `client_user_id` is a constant, there's one access
token in one file, and the access code is shared rather than per-person. That's correct for
one card and one person, and it's the thing to rework before anyone else installs the app:
friends would each need their own Plaid item, their own credentials, and real accounts to
keep them apart. Plaid also bills production per linked item.
