import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { password } = body;

    const expectedPassword = process.env.MANAGER_PASSWORD || 'chef2026';

    if (password === expectedPassword) {
      const response = NextResponse.json({ success: true, message: 'Ingelogd succesvol' });
      response.cookies.set('chef_manager_session', 'authenticated', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 30, // 30 days
      });
      return response;
    } else {
      return NextResponse.json(
        { success: false, error: 'Ongeldig wachtwoord' },
        { status: 401 }
      );
    }
  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Ongeldig verzoek' },
      { status: 400 }
    );
  }
}
