import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, serviceRoleKey);

const COOLDOWN_SECONDS = 30;

export async function POST(request) {
  try {
    const body = await request.json();
    const guess = String(body?.guess ?? '').trim();
    const sessionId = String(body?.sessionId ?? '').trim();

    if (!guess || !sessionId) {
      return NextResponse.json(
        { error: 'بيانات المحاولة غير مكتملة' },
        { status: 400 }
      );
    }

    const { data: round, error: roundError } = await supabase
      .from('rounds')
      .select('*')
      .eq('is_active', true)
      .single();

    if (roundError || !round) {
      return NextResponse.json(
        { error: 'لا توجد جولة نشطة حالياً' },
        { status: 404 }
      );
    }

    const { data: lastLog } = await supabase
      .from('logs')
      .select('created_at')
      .eq('round_id', round.id)
      .eq('session_id', sessionId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (lastLog?.created_at) {
      const elapsedSeconds = Math.floor(
        (Date.now() - new Date(lastLog.created_at).getTime()) / 1000
      );
      if (elapsedSeconds < COOLDOWN_SECONDS) {
        const remainingSeconds = COOLDOWN_SECONDS - elapsedSeconds;
        return NextResponse.json(
          {
            error: `انتظر ${remainingSeconds} ثانية قبل المحاولة التالية`,
            remainingSeconds,
            cooldown: true,
          },
          { status: 429 }
        );
      }
    }

    const isCorrect = String(round.secret_code).trim() === guess;

    const { error: insertError } = await supabase.from('logs').insert({
      round_id: round.id,
      session_id: sessionId,
      guess,
      is_correct: isCorrect,
    });

    if (insertError) {
      return NextResponse.json(
        { error: 'تعذر تسجيل المحاولة' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      correct: isCorrect,
      cooldownSeconds: COOLDOWN_SECONDS,
      message: isCorrect ? 'مبروك! فتحت الخزنة' : 'الرقم غلط، حاول تاني',
    });
  } catch (err) {
    return NextResponse.json(
      { error: 'حدث خطأ في الخادم' },
      { status: 500 }
    );
  }
}
