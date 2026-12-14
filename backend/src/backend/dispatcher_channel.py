"""The Postgres channel the API notifies when it queues a render, so the dispatcher starts at once instead of on its
next poll. Its own module so the API never imports the dispatcher."""

RENDERS_CHANNEL = "renders"
