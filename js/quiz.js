import {
  API_BASE_URL,
  API_SUCCESS_CODE,
  STORAGE_KEY_HIGH_SCORES,
  MAX_HIGH_SCORES,
  TIMER_DURATION,
} from "./constants.js";


export default class Quiz {
  constructor(category, difficulty, numberOfQuestions, playerName = "Player") {
    this.category = category;
    this.difficulty = difficulty;
    this.numberOfQuestions = Number(numberOfQuestions);
    this.playerName = playerName;

    this.score = 0;
    this.questions = [];
    this.currentQuestionIndex = 0;
    this.timerDuration = TIMER_DURATION;
    this.startTime = null;
  }

  // Get Questions
  async getQuestions() {
    const url = this.buildApiUrl();

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`HTTP Error: ${response.status}`);
    }

    const data = await response.json();

    if (data.response_code !== API_SUCCESS_CODE) {
      throw new Error(this.getApiErrorMessage(data.response_code));
    }

    this.questions = data.results;
    this.startTime = Date.now();

    return this.questions;
  }

  // API Error
  getApiErrorMessage(code) {
    if (code === 1) {
      return "Not enough questions available.";
    }

    if (code === 2) {
      return "Invalid parameter.";
    }

    if (code === 3) {
      return "Session token not found.";
    }

    if (code === 4) {
      return "Session token exhausted. Please try again.";
    }

    return "Unknown API error.";
  }

  // API URL
  buildApiUrl() {
    const params = new URLSearchParams();

    params.append("amount", this.numberOfQuestions);
    params.append("difficulty", this.difficulty);

    if (this.category) {
      params.append("category", this.category);
    }

    return `${API_BASE_URL}?${params}`;
  }

  // Score
  incrementScore() {
    this.score++;
  }

  // Current Question
  getCurrentQuestion() {
    if (this.currentQuestionIndex < this.questions.length) {
      return this.questions[this.currentQuestionIndex];
    }

    return null;
  }

  // Next Question
  nextQuestion() {
    this.currentQuestionIndex++;

    return this.currentQuestionIndex < this.questions.length;
  }

  // Check Complete
  isComplete() {
    return this.currentQuestionIndex >= this.questions.length;
  }

  // Score Percentage
  getScorePercentage() {
    return Math.round((this.score / this.numberOfQuestions) * 100);
  }

  // Save High Score
  saveHighScore() {
    const scores = this.getHighScores();

    const newScore = {
      name: this.playerName,
      score: this.score,
      total: this.numberOfQuestions,
      percentage: this.getScorePercentage(),
      difficulty: this.difficulty,
      category: this.category || "Any",
      date: new Date().toLocaleDateString(),
    };

    scores.push(newScore);

    scores.sort((a, b) => {
      return b.percentage - a.percentage;
    });

    scores.splice(MAX_HIGH_SCORES);

    localStorage.setItem(STORAGE_KEY_HIGH_SCORES, JSON.stringify(scores));
  }

  // Get High Scores
  getHighScores() {
    const scores = localStorage.getItem(STORAGE_KEY_HIGH_SCORES);

    if (!scores) {
      return [];
    }

    try {
      return JSON.parse(scores);
    } catch {
      return [];
    }
  }

  // Is High Score?
  isHighScore() {
    const scores = this.getHighScores();

    if (scores.length < MAX_HIGH_SCORES) {
      return true;
    }

    const lowestScore = scores[scores.length - 1].percentage;

    return this.getScorePercentage() > lowestScore;
  }

  // End Quiz
  endQuiz() {

    const percentage = this.getScorePercentage();

    const newHighScore = this.isHighScore();

    if (newHighScore) {
      this.saveHighScore();
    }

    const scores = this.getHighScores();

    let leaderboard = "";

    if (scores.length > 0) {
      leaderboard = `
        <div class="leaderboard">

          <h4 class="leaderboard-title">
            <i class="fa-solid fa-trophy"></i>
            Leaderboard
          </h4>

          <ul class="leaderboard-list">

            ${scores
              .map((score, index) => {
                let rankClass = "";

                if (index === 0) {
                  rankClass = "gold";
                } else if (index === 1) {
                  rankClass = "silver";
                } else if (index === 2) {
                  rankClass = "bronze";
                }

                return `
                <li class="leaderboard-item ${rankClass}">

                  <span class="leaderboard-rank">
                    #${index + 1}
                  </span>

                  <span class="leaderboard-name">
                    ${score.name}
                  </span>

                  <span class="leaderboard-score">
                    ${score.percentage}%
                  </span>

                </li>
              `;
              })
              .join("")}

          </ul>

        </div>
      `;
    }

    return `
      <div class="game-card results-card">

        <h2 class="results-title">
          Quiz Complete!
        </h2>

        <p class="results-score-display">
          ${this.score}/${this.numberOfQuestions}
        </p>

        <p class="results-percentage">
          ${percentage}% Accuracy
        </p>


        ${
          newHighScore
            ? `
              <div class="new-record-badge">
                <i class="fa-solid fa-star"></i>
                New High Score!
              </div>
            `
            : ""
        }


        ${leaderboard}


        <div class="action-buttons">

          <button class="btn-restart">
            <i class="fa-solid fa-rotate-right"></i>
            Play Again
          </button>

        </div>

      </div>
    `;
  }

  // Reset
  reset() {
    this.score = 0;
    this.questions = [];
    this.currentQuestionIndex = 0;
    this.startTime = null;
  }
}
