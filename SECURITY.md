# Security

## Report a weakness

Please do not open a public issue. Report it in private in one of these ways:

- [A private report on GitHub](https://github.com/Fragify/fragify-node/security/advisories/new)
- A message to support in [@FragifyApp](https://t.me/FragifyApp) on Telegram. Say that it is about security, and we agree on a way to send the details.

Say what can happen, how to repeat it, and which version you use. Never send an API key, a signing secret or data of a customer. Use a test key to show the problem.

You get an answer as soon as somebody has looked at it. Please give us time to publish a repaired version before you write about it in public.

## Versions

The newest version on npm gets repairs. Please update before you report something.

## What the package does for you

- It sends the API key only to an address with `https`, except on your own computer, and follows no redirects.
- It never writes the key into an error or a log.
- It compares signatures of webhooks in constant time and refuses old ones.
- It repeats a purchase only with the same data and the same key, so that it is never made twice.

## What you do

- Keep the API key and the signing secret out of your code and out of Git.
- Use the package on a server only.
- Allow only the IP addresses of your servers and set limits, both in the Mini App.
- If a key gets out, replace it in the Mini App at once.
