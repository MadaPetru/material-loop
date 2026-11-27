import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { corsHeadersFor } from '../_shared/cors.ts';
import { checkEdgeRateLimit, clientIp } from '../_shared/rateLimit.ts';

Deno.serve(async (req) => {
  const corsHeaders = corsHeadersFor(req);

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing authorization' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const ip = clientIp(req);
    const ipLimit = checkEdgeRateLimit(`delete-account:ip:${ip}`, 10, 60 * 60 * 1000);
    if (!ipLimit.ok) {
      return new Response(JSON.stringify({ error: 'rate limit exceeded' }), {
        status: 429,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
          'Retry-After': String(ipLimit.retryAfterSec),
        },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: userError,
    } = await userClient.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const userLimit = checkEdgeRateLimit(`delete-account:user:${user.id}`, 3, 60 * 60 * 1000);
    if (!userLimit.ok) {
      return new Response(JSON.stringify({ error: 'rate limit exceeded' }), {
        status: 429,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
          'Retry-After': String(userLimit.retryAfterSec),
        },
      });
    }

    const admin = createClient(supabaseUrl, serviceKey);

    // Scrub / remove marketplace data first (cascade covers most rows after 007).
    await admin.from('listings').update({ status: 'removed' }).eq('seller_id', user.id);
    await admin
      .from('profiles')
      .update({
        display_name: 'Cont șters',
        email: `deleted-${user.id}@deleted.local`,
        phone: null,
        phone_verified_at: null,
        bio: null,
        avatar_url: null,
        deactivated_at: new Date().toISOString(),
      })
      .eq('id', user.id);

    const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
    if (deleteError) {
      return new Response(JSON.stringify({ error: deleteError.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Delete failed';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
