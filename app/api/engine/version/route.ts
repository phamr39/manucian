import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const customUrl = searchParams.get('url');

    const engineUrl = customUrl || process.env.ACESTREAM_ENGINE_URL || 'http://127.0.0.1:6878';
    const response = await fetch(`${engineUrl}/webui/api/service?method=get_version`, {
      cache: 'no-store',
    });

    if (!response.ok) {
      return NextResponse.json({ error: 'Engine unreachable' }, { status: 502 });
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to connect to engine' }, { status: 500 });
  }
}
