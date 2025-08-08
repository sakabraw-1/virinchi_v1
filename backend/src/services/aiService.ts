import { GoogleGenerativeAI } from '@google/generative-ai';
import { logger } from '../utils/logger';

export interface EquipmentSearchQuery {
  query: string;
  category?: string;
  subcategory?: string;
  manufacturer?: string;
  specifications?: any;
  context?: string;
}

export interface AISearchResult {
  equipment: {
    name: string;
    category: string;
    subcategory: string;
    manufacturer: string;
    modelNumber: string;
    description: string;
    specifications: any;
    compliance: any;
    pricing: any;
    sources: string[];
  }[];
  confidence: number;
  sources: string[];
  researchNotes: string;
}

export interface ReportGenerationRequest {
  equipmentIds: string[];
  templateId: string;
  customPrompt?: string;
  context?: string;
}

export interface CADGenerationRequest {
  equipmentId: string;
  specifications: any;
  drawingType: '2D' | '3D';
  style?: 'technical' | 'schematic' | 'isometric';
}

class AIService {
  private genAI: GoogleGenerativeAI;
  private model: any;

  constructor() {
    if (!process.env.GOOGLE_AI_API_KEY) {
      throw new Error('Google AI API key is required');
    }
    
    this.genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY);
    this.model = this.genAI.getGenerativeModel({ model: 'gemini-pro' });
  }

  /**
   * Search for equipment using AI
   */
  async searchEquipment(searchQuery: EquipmentSearchQuery): Promise<AISearchResult> {
    try {
      const prompt = this.buildEquipmentSearchPrompt(searchQuery);
      
      logger.info('Starting AI equipment search', { query: searchQuery.query });
      
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      
      // Parse the AI response
      const parsedResult = this.parseEquipmentSearchResponse(text);
      
      logger.info('AI equipment search completed', { 
        foundEquipment: parsedResult.equipment.length,
        confidence: parsedResult.confidence 
      });
      
      return parsedResult;
    } catch (error) {
      logger.error('AI equipment search failed', error);
      throw new Error('Failed to search equipment using AI');
    }
  }

  /**
   * Generate equipment report using AI
   */
  async generateReport(request: ReportGenerationRequest, equipmentData: any[]): Promise<string> {
    try {
      const prompt = this.buildReportGenerationPrompt(request, equipmentData);
      
      logger.info('Starting AI report generation', { 
        templateId: request.templateId,
        equipmentCount: equipmentData.length 
      });
      
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      
      logger.info('AI report generation completed');
      
      return text;
    } catch (error) {
      logger.error('AI report generation failed', error);
      throw new Error('Failed to generate report using AI');
    }
  }

  /**
   * Generate CAD specifications using AI
   */
  async generateCADSpecs(request: CADGenerationRequest, equipmentData: any): Promise<any> {
    try {
      const prompt = this.buildCADGenerationPrompt(request, equipmentData);
      
      logger.info('Starting AI CAD specification generation', { 
        equipmentId: request.equipmentId,
        drawingType: request.drawingType 
      });
      
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      
      // Parse the CAD specifications
      const cadSpecs = this.parseCADResponse(text);
      
      logger.info('AI CAD specification generation completed');
      
      return cadSpecs;
    } catch (error) {
      logger.error('AI CAD generation failed', error);
      throw new Error('Failed to generate CAD specifications using AI');
    }
  }

  /**
   * Build equipment search prompt
   */
  private buildEquipmentSearchPrompt(searchQuery: EquipmentSearchQuery): string {
    return `
You are an expert equipment research assistant for engineering and construction professionals. 
Your task is to search for and provide detailed information about industrial equipment.

Search Query: "${searchQuery.query}"
${searchQuery.category ? `Category Filter: ${searchQuery.category}` : ''}
${searchQuery.subcategory ? `Subcategory Filter: ${searchQuery.subcategory}` : ''}
${searchQuery.manufacturer ? `Manufacturer Filter: ${searchQuery.manufacturer}` : ''}
${searchQuery.context ? `Additional Context: ${searchQuery.context}` : ''}

Please provide a comprehensive response in the following JSON format:
{
  "equipment": [
    {
      "name": "Equipment Name",
      "category": "Category",
      "subcategory": "Subcategory", 
      "manufacturer": "Manufacturer Name",
      "modelNumber": "Model Number",
      "description": "Detailed description of the equipment",
      "specifications": {
        "dimensions": {"length": 0, "width": 0, "height": 0, "weight": 0, "unit": "mm"},
        "performance": {"capacity": 0, "powerConsumption": 0, "efficiency": 0},
        "technical": {}
      },
      "compliance": {
        "standards": ["Standard 1", "Standard 2"],
        "certifications": ["Cert 1", "Cert 2"],
        "safetyRatings": ["Rating 1"]
      },
      "pricing": {
        "basePrice": 0,
        "currency": "USD",
        "priceRange": {"min": 0, "max": 0}
      },
      "sources": ["Source URL 1", "Source URL 2"]
    }
  ],
  "confidence": 0.95,
  "sources": ["Research Source 1", "Research Source 2"],
  "researchNotes": "Additional research notes and recommendations"
}

Focus on providing accurate, detailed technical specifications and current market information.
Include at least 3-5 relevant equipment options if available.
Ensure all specifications are realistic and based on actual equipment standards.
`;
  }

  /**
   * Build report generation prompt
   */
  private buildReportGenerationPrompt(request: ReportGenerationRequest, equipmentData: any[]): string {
    const equipmentSummary = equipmentData.map(eq => 
      `${eq.name} (${eq.manufacturer} ${eq.modelNumber})`
    ).join(', ');

    return `
You are a professional technical report writer specializing in engineering equipment analysis.
Generate a comprehensive technical report based on the following equipment data.

Template ID: ${request.templateId}
Equipment: ${equipmentSummary}
${request.customPrompt ? `Custom Requirements: ${request.customPrompt}` : ''}
${request.context ? `Project Context: ${request.context}` : ''}

Equipment Data:
${JSON.stringify(equipmentData, null, 2)}

Please generate a detailed technical report with the following structure:
1. Executive Summary
2. Equipment Overview
3. Technical Specifications Analysis
4. Performance Comparison
5. Compliance and Standards Review
6. Cost Analysis
7. Recommendations
8. Conclusion

The report should be:
- Professional and technical in tone
- Include specific technical details and specifications
- Provide comparative analysis where applicable
- Include recommendations based on the equipment analysis
- Be suitable for engineering and construction professionals
- Include proper technical terminology and industry standards

Format the response in clean, professional Markdown format.
`;
  }

  /**
   * Build CAD generation prompt
   */
  private buildCADGenerationPrompt(request: CADGenerationRequest, equipmentData: any): string {
    return `
You are a CAD design specialist. Generate detailed 2D CAD drawing specifications for the following equipment.

Equipment: ${equipmentData.name}
Manufacturer: ${equipmentData.manufacturer}
Model: ${equipmentData.modelNumber}
Drawing Type: ${request.drawingType}
Style: ${request.style || 'technical'}

Equipment Specifications:
${JSON.stringify(equipmentData.specifications, null, 2)}

Generate CAD specifications in the following JSON format:
{
  "drawingSpecs": {
    "views": ["front", "side", "top"],
    "dimensions": {
      "overall": {"length": 0, "width": 0, "height": 0, "unit": "mm"},
      "details": [{"component": "name", "dimension": 0, "unit": "mm"}]
    },
    "components": [
      {
        "name": "Component Name",
        "type": "rectangle|circle|line|text",
        "position": {"x": 0, "y": 0},
        "dimensions": {"width": 0, "height": 0},
        "properties": {"lineWidth": 1, "color": "black"}
      }
    ],
    "annotations": [
      {
        "type": "dimension|text|symbol",
        "position": {"x": 0, "y": 0},
        "content": "annotation text",
        "style": {"fontSize": 12, "color": "black"}
      }
    ],
    "layers": ["dimensions", "centerlines", "hatching", "text"],
    "scale": "1:1",
    "units": "mm"
  },
  "metadata": {
    "title": "Drawing Title",
    "drawingNumber": "DWG-001", 
    "revision": "A",
    "createdBy": "AI Generator",
    "dateCreated": "current_date"
  }
}

Ensure all dimensions are accurate and based on the provided specifications.
Include proper technical drawing conventions and standards.
`;
  }

  /**
   * Parse equipment search response
   */
  private parseEquipmentSearchResponse(response: string): AISearchResult {
    try {
      // Clean the response and extract JSON
      const cleanResponse = response.replace(/```json|```/g, '').trim();
      const parsed = JSON.parse(cleanResponse);
      
      return {
        equipment: parsed.equipment || [],
        confidence: parsed.confidence || 0.5,
        sources: parsed.sources || [],
        researchNotes: parsed.researchNotes || ''
      };
    } catch (error) {
      logger.error('Failed to parse AI equipment search response', error);
      
      // Return fallback response
      return {
        equipment: [],
        confidence: 0,
        sources: [],
        researchNotes: 'Failed to parse AI response'
      };
    }
  }

  /**
   * Parse CAD response
   */
  private parseCADResponse(response: string): any {
    try {
      const cleanResponse = response.replace(/```json|```/g, '').trim();
      return JSON.parse(cleanResponse);
    } catch (error) {
      logger.error('Failed to parse AI CAD response', error);
      return {
        drawingSpecs: {
          views: [],
          dimensions: {},
          components: [],
          annotations: [],
          layers: [],
          scale: '1:1',
          units: 'mm'
        },
        metadata: {
          title: 'CAD Drawing',
          drawingNumber: 'DWG-001',
          revision: 'A',
          createdBy: 'AI Generator',
          dateCreated: new Date().toISOString()
        }
      };
    }
  }

  /**
   * Get AI model status
   */
  async getModelStatus(): Promise<{ status: string; model: string }> {
    try {
      // Simple test to verify the model is working
      const result = await this.model.generateContent('Test connection');
      const response = await result.response;
      
      return {
        status: 'connected',
        model: 'gemini-pro'
      };
    } catch (error) {
      logger.error('AI model status check failed', error);
      return {
        status: 'disconnected',
        model: 'gemini-pro'
      };
    }
  }
}

export default new AIService();
