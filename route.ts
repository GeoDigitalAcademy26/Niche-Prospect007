import { NextResponse } from 'next/server';
import { getUser, createClient } from '@/lib/supabase/server';
import { stripe, PRICE_PRO, APP_URL } from '@/lib/stripe';

export async function POST() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });

  const supabase = await createClient();
  const { data: profile } = await supabase
    .from('profiles')
    .select('stripe_customer_id, email')
    .eq('id', user.id)
    .single();

  let customerId = profile?.stripe_customer_id;
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: profile?.email || user.email!,
      metadata: { supabase_user_id: user.id }
    });
    customerId = customer.id;
    await supabase.from('profiles').update({ stripe_customer_id: customerId }).eq('id', user.id);
  }

  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    customer: customerId,
    line_items: [{ price: PRICE_PRO, quantity: 1 }],
    allow_promotion_codes: true,
    success_url: `${APP_URL}/dashboard?upgraded=1`,
    cancel_url: `${APP_URL}/pricing`
  });

  return NextResponse.json({ url: session.url });
}
