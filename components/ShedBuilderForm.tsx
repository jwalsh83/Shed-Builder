import React from 'react';
import { ShedConfig } from '../types';
import { LoaderIcon } from './icons/LoaderIcon';
import { ImageUploader } from './ImageUploader';
import { ChevronDownIcon } from './icons/ChevronDownIcon';
import { AlertTriangleIcon } from './icons/AlertTriangleIcon';

interface ShedBuilderFormProps {
  config: ShedConfig;
  onConfigChange: (newConfig: Partial<ShedConfig>) => void;
  onSubmit: () => void;
  isLoading: boolean;
  onFilesChange: (files: File[]) => void;
  onAnalyze: () => void;
  isAnalyzing: boolean;
  analysisError: string | null;
  images: File[];
}

const formRowClass = "flex flex-col space-y-2";
const labelClass = "font-medium text-slate-700 text-sm";
const selectClass = "w-full p-2 border border-slate-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 transition bg-white text-slate-900 appearance-none pr-8";
const sliderLabelClass = "flex justify-between items-center text-sm";

export const ShedBuilderForm: React.FC<ShedBuilderFormProps> = ({ config, onConfigChange, onSubmit, isLoading, onFilesChange, onAnalyze, isAnalyzing, analysisError, images }) => {
  const handleNumericChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onConfigChange({ [e.target.name]: parseInt(e.target.value, 10) });
  };
  
  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onConfigChange({ [e.target.name]: e.target.value });
  };

  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }} className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-slate-800">Shed Specifications</h2>
        <p className="text-sm text-slate-500 mt-1">Upload images to auto-fill, or set manually.</p>
      </div>

      <div className={formRowClass}>
        <label className={labelClass}>Design Inspiration</label>
        <ImageUploader onFilesChange={onFilesChange} maxFiles={5} />
      </div>

      <div className="space-y-2">
        <button
            type="button"
            onClick={onAnalyze}
            disabled={isAnalyzing || images.length === 0}
            className="w-full bg-slate-700 text-white font-bold py-2 px-4 rounded-lg hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-slate-500 transition-all duration-200 ease-in-out disabled:bg-slate-400 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
        >
            {isAnalyzing && <LoaderIcon className="animate-spin h-5 w-5" />}
            <span>{isAnalyzing ? 'Analyzing...' : 'Analyze Images'}</span>
        </button>
        {analysisError && (
          <div className="flex items-start space-x-2 text-sm text-red-600">
            <AlertTriangleIcon className="h-4 w-4 mt-0.5 flex-shrink-0" />
            <p>{analysisError}</p>
          </div>
        )}
      </div>
      
      <div className="relative border-t border-slate-200 mt-6 pt-6">
        <span className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 bg-white px-2 text-xs text-slate-500 uppercase whitespace-nowrap">Or Manually Configure</span>
      </div>
      
      <div className={formRowClass}>
        <label htmlFor="width" className={labelClass}>
          <div className={sliderLabelClass}>
            <span>Width</span>
            <span className="font-bold text-blue-600">{config.width} ft</span>
          </div>
        </label>
        <input
          type="range"
          id="width"
          name="width"
          min="4"
          max="24"
          step="1"
          value={config.width}
          onChange={handleNumericChange}
          className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
        />
      </div>

      <div className={formRowClass}>
        <label htmlFor="depth" className={labelClass}>
          <div className={sliderLabelClass}>
            <span>Depth</span>
            <span className="font-bold text-blue-600">{config.depth} ft</span>
          </div>
        </label>
        <input
          type="range"
          id="depth"
          name="depth"
          min="4"
          max="32"
          step="1"
          value={config.depth}
          onChange={handleNumericChange}
          className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
        />
      </div>

      <div className={formRowClass}>
        <label htmlFor="height" className={labelClass}>
           <div className={sliderLabelClass}>
            <span>Wall Height</span>
            <span className="font-bold text-blue-600">{config.height} ft</span>
          </div>
        </label>
        <input
          type="range"
          id="height"
          name="height"
          min="6"
          max="12"
          step="1"
          value={config.height}
          onChange={handleNumericChange}
          className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
        />
      </div>

      <div className={formRowClass}>
        <label htmlFor="roofStyle" className={labelClass}>Roof Style</label>
        <div className="relative">
            <select id="roofStyle" name="roofStyle" value={config.roofStyle} onChange={handleSelectChange} className={selectClass}>
              <option>Gable</option>
              <option>Lean-to</option>
              <option>Gambrel</option>
              <option>Saltbox</option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-700">
                <ChevronDownIcon className="h-4 w-4" />
            </div>
        </div>
      </div>

      <div className={formRowClass}>
        <label htmlFor="siding" className={labelClass}>Siding Material</label>
         <div className="relative">
            <select id="siding" name="siding" value={config.siding} onChange={handleSelectChange} className={selectClass}>
              <option>T1-11 Plywood</option>
              <option>Vinyl</option>
              <option>Wood Lap</option>
              <option>Metal</option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-700">
                <ChevronDownIcon className="h-4 w-4" />
            </div>
        </div>
      </div>
      
      <div className={formRowClass}>
        <label htmlFor="roofing" className={labelClass}>Roofing Material</label>
        <div className="relative">
            <select id="roofing" name="roofing" value={config.roofing} onChange={handleSelectChange} className={selectClass}>
              <option>Asphalt Shingles</option>
              <option>Metal</option>
              <option>Cedar Shakes</option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-700">
                <ChevronDownIcon className="h-4 w-4" />
            </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all duration-200 ease-in-out disabled:bg-slate-400 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
      >
        {isLoading && <LoaderIcon className="animate-spin h-5 w-5" />}
        <span>{isLoading ? 'Generating Plan...' : 'Generate Plan'}</span>
      </button>
    </form>
  );
};