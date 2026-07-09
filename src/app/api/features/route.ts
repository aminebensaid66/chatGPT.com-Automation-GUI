import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const folderPath = searchParams.get('path');

  if (!folderPath) {
    return NextResponse.json({ error: 'Project path required' }, { status: 400 });
  }

  try {
    // Resolve the path and construct features.json path
    const resolvedPath = path.resolve(folderPath);
    const featuresFilePath = path.join(resolvedPath, 'features.json');

    // Check if file exists
    try {
      await fs.access(featuresFilePath);
    } catch {
      return NextResponse.json(
        { error: `features.json not found at ${featuresFilePath}` },
        { status: 404 }
      );
    }

    // Read and parse features.json
    const content = await fs.readFile(featuresFilePath, 'utf-8');
    const features = JSON.parse(content);

    // Validate it's an array
    if (!Array.isArray(features)) {
      return NextResponse.json(
        { error: 'features.json must contain an array of features' },
        { status: 400 }
      );
    }

    return NextResponse.json(features);
  } catch (error) {
    console.error('Failed to load features:', error);
    return NextResponse.json(
      { error: 'Failed to load features', details: (error as Error).message },
      { status: 500 }
    );
  }
}
