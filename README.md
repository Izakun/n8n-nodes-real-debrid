# n8n-nodes-real-debrid

[![npm version](https://img.shields.io/npm/v/n8n-nodes-real-debrid.svg)](https://www.npmjs.com/package/n8n-nodes-real-debrid)

n8n community node for Real-Debrid via its REST API

Install via **Settings → Community Nodes → Install** → `n8n-nodes-real-debrid`.

## Usage example

Read your account info:

1. Add the node after a trigger (e.g. *When clicking 'Test workflow'*).
2. Select your credential.
3. **Get User**.
4. Execute the node — example output:

```json
{ "username": "izakun", "type": "premium", "premium": 1234567, "expiration": "2027-01-01T00:00:00Z" }
```

## Disclaimer
Not affiliated with or endorsed by the respective project.
