import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { code, codeVerifier, redirectUri } = await request.json();

    if (!code || !codeVerifier || !redirectUri) {
      return NextResponse.json(
        { error: 'Missing required parameters' },
        { status: 400 }
      );
    }

    // Exchange authorization code for tokens
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID || '',
        client_secret: process.env.GOOGLE_CLIENT_SECRET || '',
        code,
        grant_type: 'authorization_code',
        redirect_uri: redirectUri,
        code_verifier: codeVerifier,
      }),
    });

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.json();
      console.error('Google token exchange failed:', errorData);
      return NextResponse.json(
        { error: 'Failed to exchange authorization code' },
        { status: 400 }
      );
    }

    const tokens = await tokenResponse.json();

    // Get user information from Google
    const userResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: {
        Authorization: `Bearer ${tokens.access_token}`,
      },
    });

    if (!userResponse.ok) {
      console.error('Failed to get user info from Google');
      return NextResponse.json(
        { error: 'Failed to get user information' },
        { status: 400 }
      );
    }

    const googleUser = await userResponse.json();

    // Create or update user in your database
    const user = {
      id: googleUser.id,
      email: googleUser.email,
      firstName: googleUser.given_name || '',
      lastName: googleUser.family_name || '',
      avatar: googleUser.picture,
      role: 'user',
      subscription: {
        tier: 'free' as const,
        usage: {
          sessionsUsed: 0,
          sessionsLimit: 5,
        },
      },
      oauthProviders: [{
        provider: 'google' as const,
        providerId: googleUser.id,
        email: googleUser.email,
        connectedAt: new Date(),
        lastUsed: new Date(),
      }],
    };

    // Generate your application's access token
    const accessToken = generateAccessToken(user);

    return NextResponse.json({
      user,
      accessToken,
      refreshToken: tokens.refresh_token,
      expiresIn: tokens.expires_in,
    });

  } catch (error) {
    console.error('OAuth Google error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Helper function to generate JWT token (in real app, use proper JWT library)
function generateAccessToken(user: any): string {
  // In a real application, use a proper JWT library like jsonwebtoken
  const payload = {
    userId: user.id,
    email: user.email,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + (24 * 60 * 60), // 24 hours
  };
  
  // This is a simplified token - use proper JWT signing in production
  return btoa(JSON.stringify(payload));
}