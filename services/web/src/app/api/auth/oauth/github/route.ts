import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { code, codeVerifier, redirectUri } = await request.json();

    if (!code || !redirectUri) {
      return NextResponse.json(
        { error: 'Missing required parameters' },
        { status: 400 }
      );
    }

    // Exchange authorization code for tokens
    const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        client_id: process.env.GITHUB_CLIENT_ID || '',
        client_secret: process.env.GITHUB_CLIENT_SECRET || '',
        code,
        redirect_uri: redirectUri,
      }),
    });

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.text();
      console.error('GitHub token exchange failed:', errorData);
      return NextResponse.json(
        { error: 'Failed to exchange authorization code' },
        { status: 400 }
      );
    }

    const tokens = await tokenResponse.json();

    if (tokens.error) {
      console.error('GitHub OAuth error:', tokens);
      return NextResponse.json(
        { error: tokens.error_description || 'OAuth failed' },
        { status: 400 }
      );
    }

    // Get user information from GitHub
    const userResponse = await fetch('https://api.github.com/user', {
      headers: {
        Authorization: `Bearer ${tokens.access_token}`,
        'User-Agent': 'AI-Interview-Platform',
      },
    });

    if (!userResponse.ok) {
      console.error('Failed to get user info from GitHub');
      return NextResponse.json(
        { error: 'Failed to get user information' },
        { status: 400 }
      );
    }

    const githubUser = await userResponse.json();

    // Get user's primary email from GitHub
    const emailResponse = await fetch('https://api.github.com/user/emails', {
      headers: {
        Authorization: `Bearer ${tokens.access_token}`,
        'User-Agent': 'AI-Interview-Platform',
      },
    });

    let email = githubUser.email;
    if (!email && emailResponse.ok) {
      const emails = await emailResponse.json();
      const primaryEmail = emails.find((e: any) => e.primary && e.verified);
      email = primaryEmail?.email || emails[0]?.email;
    }

    if (!email) {
      return NextResponse.json(
        { error: 'No verified email found in GitHub account' },
        { status: 400 }
      );
    }

    // Create or update user in your database
    const user = {
      id: githubUser.id.toString(),
      email,
      firstName: githubUser.name?.split(' ')[0] || githubUser.login,
      lastName: githubUser.name?.split(' ').slice(1).join(' ') || '',
      avatar: githubUser.avatar_url,
      role: 'user',
      subscription: {
        tier: 'free' as const,
        usage: {
          sessionsUsed: 0,
          sessionsLimit: 5,
        },
      },
      oauthProviders: [{
        provider: 'github' as const,
        providerId: githubUser.id.toString(),
        email,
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
      expiresIn: 3600, // GitHub tokens don't expire, but we set our own
    });

  } catch (error) {
    console.error('OAuth GitHub error:', error);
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