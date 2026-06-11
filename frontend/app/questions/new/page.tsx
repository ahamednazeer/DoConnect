'use client';
import DoConnectLayout from '@/components/DoConnectLayout';
import CreateQuestionForm from '@/components/CreateQuestionForm';

export default function NewQuestionPage() {
  return (
    <DoConnectLayout title="Ask a Question">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="font-chivo font-bold text-2xl text-[#e8f4fd] mb-2">Ask a Question</h1>
          <p className="text-[#7aa3c8] text-sm">
            Your question will be reviewed by admins before being published
          </p>
        </div>

        <div className="card">
          <CreateQuestionForm />
        </div>
      </div>
    </DoConnectLayout>
  );
}
