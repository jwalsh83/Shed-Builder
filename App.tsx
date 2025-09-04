
import React, { useState, useCallback } from 'react';
import { ShedConfig, ShedPlan } from './types';
import { ShedBuilderForm } from './components/ShedBuilderForm';
import { PlanDisplay } from './components/PlanDisplay';
import { generateShedPlan, analyzeShedImages } from './services/geminiService';
import { BlueprintIcon } from './components/icons/BlueprintIcon';
import { GithubIcon } from './components/icons/GithubIcon';

const App: React.FC = () => {
  const [shedConfig, setShedConfig] = useState<ShedConfig>({
    width: 8,
    depth: 12,
    height: 10,
    roofStyle: 'Gable',
    siding: 'T1-11 Plywood',
    roofing: 'Asphalt Shingles',
  });
  const [generatedPlan, setGeneratedPlan] = useState<ShedPlan | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [images, setImages] = useState<File[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const handleConfigChange = useCallback((newConfig: Partial<ShedConfig>) => {
    setShedConfig(prev => ({ ...prev, ...newConfig }));
  }, []);

  const handleFilesChange = useCallback((files: File[]) => {
      setImages(files);
  }, []);

  const handleAnalyzeImages = async () => {
      if (images.length === 0) return;
      setIsAnalyzing(true);
      setAnalysisError(null);
      setError(null);
      setGeneratedPlan(null);

      try {
          const imageParts = await Promise.all(
              images.map(async (file) => {
                  const base64EncodedData = await new Promise<string>((resolve, reject) => {
                      const reader = new FileReader();
                      reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
                      reader.onerror = (error) => reject(error);
                      reader.readAsDataURL(file);
                  });
                  return {
                      mimeType: file.type,
                      data: base64EncodedData,
                  };
              })
          );
          
          const analyzedConfig = await analyzeShedImages(imageParts);
          
          const clampedConfig: Partial<ShedConfig> = { ...analyzedConfig };
          if (analyzedConfig.width) clampedConfig.width = Math.max(4, Math.min(24, analyzedConfig.width));
          if (analyzedConfig.depth) clampedConfig.depth = Math.max(4, Math.min(32, analyzedConfig.depth));
          if (analyzedConfig.height) clampedConfig.height = Math.max(6, Math.min(12, analyzedConfig.height));

          handleConfigChange(clampedConfig);

      } catch (err) {
          setAnalysisError(err instanceof Error ? err.message : 'An unknown error occurred during analysis.');
          console.error(err);
      } finally {
          setIsAnalyzing(false);
      }
  };

  const handleGeneratePlan = async () => {
    setIsLoading(true);
    setError(null);
    setAnalysisError(null);
    setGeneratedPlan(null);
    try {
      const imageParts = await Promise.all(
          images.map(async (file) => {
              const base64EncodedData = await new Promise<string>((resolve, reject) => {
                  const reader = new FileReader();
                  reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
                  reader.onerror = (error) => reject(error);
                  reader.readAsDataURL(file);
              });
              return {
                  mimeType: file.type,
                  data: base64EncodedData,
              };
          })
      );

      const plan = await generateShedPlan(shedConfig, imageParts);
      setGeneratedPlan(plan);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800">
      <header className="bg-white shadow-sm">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <BlueprintIcon className="h-8 w-8 text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-900">Shed Plan AI Generator</h1>
          </div>
          <a href="https://github.com/google/genai-projects" target="_blank" rel="noopener noreferrer" className="text-slate-500 hover:text-slate-800 transition-colors">
            <GithubIcon className="h-7 w-7" />
          </a>
        </div>
      </header>

      <main className="container mx-auto p-4 sm:p-6 lg:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <aside className="lg:col-span-4 xl:col-span-3">
            <div className="bg-white rounded-xl shadow-md p-6 sticky top-8">
              <ShedBuilderForm
                config={shedConfig}
                onConfigChange={handleConfigChange}
                onSubmit={handleGeneratePlan}
                isLoading={isLoading}
                onFilesChange={handleFilesChange}
                onAnalyze={handleAnalyzeImages}
                isAnalyzing={isAnalyzing}
                analysisError={analysisError}
                images={images}
              />
            </div>
          </aside>

          <section className="lg:col-span-8 xl:col-span-9">
            <PlanDisplay
              plan={generatedPlan}
              isLoading={isLoading}
              error={error}
            />
          </section>
        </div>
      </main>
    </div>
  );
};

export default App;