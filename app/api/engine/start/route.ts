import { NextResponse } from 'next/server';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const customUrl = searchParams.get('url');

    if (!id) {
        return NextResponse.json({ error: 'Content ID required' }, { status: 400 });
    }

    try {
        // Request the playback URL from the engine
        // Using format=json to get the playback_url
        const engineUrl = customUrl || process.env.ACESTREAM_ENGINE_URL || 'http://127.0.0.1:6878';
        const url = `${engineUrl}/ace/manifest.m3u8?format=json&id=${id}`;

        const response = await fetch(url, {
            cache: 'no-store',
        });

        if (!response.ok) {
            return NextResponse.json({ error: 'Engine error' }, { status: response.status });
        }

        const data = await response.json();
        return NextResponse.json(data);
    } catch (error) {
        return NextResponse.json({ error: 'Failed to start stream' }, { status: 500 });
    }
}
