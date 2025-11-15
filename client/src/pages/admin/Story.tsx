import AdminLayout from './components/AdminLayout';
import { StoryTabContent } from './components/StoryTabContent';

export default function StoryPage() {
  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">La Nostra Storia</h1>
          <p className="text-gray-500 mt-2">
            Gestisci le sezioni "Come Ci Siamo Conosciuti" e "La Proposta"
          </p>
        </div>

        <StoryTabContent />
      </div>
    </AdminLayout>
  );
}
