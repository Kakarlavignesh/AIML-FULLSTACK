const db = require('../config/db');

class Analysis {
  static async find({ userId }) {
    const result = await db.query(
      'SELECT * FROM analyses WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    );
    // Map snake_case to camelCase for the frontend
    return result.rows.map(row => ({
      _id: row.id,
      userId: row.user_id,
      fileName: row.file_name,
      fileType: row.file_type,
      jobDescription: row.job_description,
      atsScore: row.ats_score,
      matchPercentage: row.match_percentage,
      skillsFound: row.skills_found,
      missingSkills: row.missing_skills,
      strengths: row.strengths,
      weaknesses: row.weaknesses,
      suggestions: row.suggestions,
      resumeSummary: row.resume_summary,
      createdAt: row.created_at
    }));
  }

  static async findOneAndDelete({ _id, userId }) {
    const result = await db.query(
      'DELETE FROM analyses WHERE id = $1 AND user_id = $2 RETURNING *',
      [_id, userId]
    );
    return result.rows[0];
  }

  static async create(data) {
    const result = await db.query(
      `INSERT INTO analyses (
        user_id, file_name, file_type, job_description, ats_score, 
        match_percentage, skills_found, missing_skills, strengths, 
        weaknesses, suggestions, resume_summary
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING *`,
      [
        data.userId, data.fileName, data.fileType, data.jobDescription || '',
        data.atsScore, data.matchPercentage, 
        JSON.stringify(data.skillsFound || []),
        JSON.stringify(data.missingSkills || []),
        JSON.stringify(data.strengths || []),
        JSON.stringify(data.weaknesses || []),
        JSON.stringify(data.suggestions || []),
        data.resumeSummary || ''
      ]
    );
    const row = result.rows[0];
    return {
      _id: row.id,
      userId: row.user_id,
      fileName: row.file_name,
      fileType: row.file_type,
      jobDescription: row.job_description,
      atsScore: row.ats_score,
      matchPercentage: row.match_percentage,
      skillsFound: row.skills_found,
      missingSkills: row.missing_skills,
      strengths: row.strengths,
      weaknesses: row.weaknesses,
      suggestions: row.suggestions,
      resumeSummary: row.resume_summary,
      createdAt: row.created_at
    };
  }
}

module.exports = Analysis;
