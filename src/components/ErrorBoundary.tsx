import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message || 'เกิดข้อผิดพลาดในการเชื่อมต่อข้อมูล';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed?.error) {
        readable = parsed.error.includes('Quota exceeded')
          ? 'ใช้งานโควตาฐานข้อมูลรายวันเต็มแล้ว กรุณารอรีเซ็ตวันถัดไปหรือใช้งานในโหมด Local'
          : `การเข้าถึงข้อมูลถูกปฏิเสธ (${parsed.operationType || 'operation'})`;
      }
    } catch {
      // Keep original message
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Pinora ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen pinora-canvas flex items-center justify-center p-6">
          <div className="glass-card rounded-[24px] p-8 max-w-md w-full text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-lg font-extrabold text-slate-800">เกิดข้อผิดพลาดชั่วคราว</h1>
            <p className="text-xs text-slate-500 mt-2 leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#7C5DFA] to-[#684AF2] text-white text-xs font-semibold shadow-sm hover:brightness-105"
            >
              <RotateCcw className="w-4 h-4" />
              โหลดหน้าใหม่
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
