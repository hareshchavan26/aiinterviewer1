'use client';

import { AppLayout } from '@/components/layout/AppLayout';
import { AIChat } from '@/components/chat/AIChat';

export default function ChatPage() {
  return (
    <AppLayout>
      <div className="h-screen flex flex-col">
        <div className="flex-1 overflow-hidden">
          <AIChat />
        </div>
      </div>
    </AppLayout>
  );
}