import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { context, reddit } from '@devvit/web/server';
import { createPost } from '../core/post';
import { devResetPlayerDay } from '../core/store';
import { getTodayUtc } from '../core/sanitize';

export const menu = new Hono();

menu.post('/post-create', async (c) => {
  try {
    const post = await createPost();

    return c.json<UiResponse>(
      {
        navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${post.id}`,
      },
      200
    );
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    return c.json<UiResponse>(
      {
        showToast: 'Failed to create post',
      },
      400
    );
  }
});

menu.post('/reset-my-daily', async (c) => {
  try {
    const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
    await devResetPlayerDay(username, getTodayUtc());
    return c.json<UiResponse>({ showToast: "Today's challenge reset — reopen the app to replay." }, 200);
  } catch (error) {
    console.error(`Error resetting daily challenge: ${error}`);
    return c.json<UiResponse>({ showToast: 'Failed to reset.' }, 400);
  }
});

menu.post('/example-form', async (c) => {
  return c.json<UiResponse>(
    {
      showForm: {
        name: 'exampleForm',
        form: {
          title: 'Example form',
          fields: [{ name: 'message', label: 'Message', type: 'string' }],
        },
      },
    },
    200
  );
});
