import {
  ANIMATION_DURATION,
  QUESTION_TRANSITION_DELAY,
  TIMER_DURATION,
  TIMER_WARNING_THRESHOLD,
  ANSWER_KEYS,
} from "./constants.js";


export default class Question {
  constructor(quiz, container, onQuizEnd) {
    this.quiz = quiz;
    this.container = container;
    this.onQuizEnd = onQuizEnd;

    const data = quiz.getCurrentQuestion();

    this.question = this.decodeHtml(data.question);
    this.correctAnswer = this.decodeHtml(data.correct_answer);
    this.category = this.decodeHtml(data.category);

    this.wrongAnswers = data.incorrect_answers.map((answer) =>
      this.decodeHtml(answer),
    );

    this.allAnswers = this.shuffleAnswers();

    this.index = quiz.currentQuestionIndex;
    this.answered = false;
    this.timerInterval = null;
    this.timeRemaining = TIMER_DURATION;
    this.keyboardHandler = null;
  }

  // Decode HTML
  decodeHtml(html) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");

    return doc.documentElement.textContent;
  }

  // Shuffle Answers
  shuffleAnswers() {
    const answers = [...this.wrongAnswers, this.correctAnswer];

    for (let i = answers.length - 1; i > 0; i--) {
      const random = Math.floor(Math.random() * (i + 1));

      [answers[i], answers[random]] = [answers[random], answers[i]];
    }

    return answers;
  }

  // Progress
  getProgress() {
    return Math.round(((this.index + 1) / this.quiz.numberOfQuestions) * 100);
  }

  // Difficulty Icon
  getDifficultyIcon() {
    if (this.quiz.difficulty === "easy") {
      return "fa-face-smile";
    }

    if (this.quiz.difficulty === "medium") {
      return "fa-face-meh";
    }

    if (this.quiz.difficulty === "hard") {
      return "fa-skull";
    }

    return "fa-gauge-high";
  }

  // Display Question
  displayQuestion() {
    this.container.innerHTML = `
      <div class="game-card question-card">

        <div class="xp-bar-container">
          <div class="xp-bar-header">
            <span class="xp-label">
              <i class="fa-solid fa-bolt"></i>
              Progress
            </span>

            <span class="xp-value">
              Round ${this.index + 1}/${this.quiz.numberOfQuestions}
            </span>
          </div>

          <div class="xp-bar">
            <div
              class="xp-bar-fill"
              style="width: ${this.getProgress()}%"
            ></div>
          </div>
        </div>


        <div class="stats-row">

          <div class="stat-badge category">
            <i class="fa-solid fa-bookmark"></i>
            <span>${this.category}</span>
          </div>

          <div class="stat-badge difficulty ${this.quiz.difficulty}">
            <i class="fa-solid ${this.getDifficultyIcon()}"></i>
            <span>${this.quiz.difficulty}</span>
          </div>

          <div class="stat-badge timer">
            <i class="fa-solid fa-stopwatch"></i>
            <span class="timer-value">${this.timeRemaining}</span>s
          </div>

          <div class="stat-badge counter">
            <i class="fa-solid fa-gamepad"></i>
            <span>
              ${this.index + 1}/${this.quiz.numberOfQuestions}
            </span>
          </div>

        </div>


        <h2 class="question-text">
          ${this.question}
        </h2>


        <div class="answers-grid">

          ${this.allAnswers
            .map(
              (answer, index) => `
            <button
              class="answer-btn"
              data-index="${index}"
              data-answer="${answer.replace(/"/g, "&quot;")}"
            >
              <span class="answer-key">${index + 1}</span>
              <span class="answer-text">${answer}</span>
            </button>
          `,
            )
            .join("")}

        </div>


        <p class="keyboard-hint">
          <i class="fa-regular fa-keyboard"></i>
          Press 1-${this.allAnswers.length} to select
        </p>


        <div class="score-panel">
          <div class="score-item">
            <div class="score-item-label">Score</div>
            <div class="score-item-value">
              ${this.quiz.score}
            </div>
          </div>
        </div>

      </div>
    `;

    this.addEventListeners();
    this.startTimer();
  }

  // Events
  addEventListeners() {
    const buttons = document.querySelectorAll(".answer-btn");

    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        this.checkAnswer(button);
      });
    });

    this.keyboardHandler = (event) => {
      if (!ANSWER_KEYS.includes(event.key)) {
        return;
      }

      const index = Number(event.key) - 1;

      if (index < buttons.length) {
        this.checkAnswer(buttons[index]);
      }
    };

    document.addEventListener("keydown", this.keyboardHandler);
  }

  removeEventListeners() {
    if (this.keyboardHandler) {
      document.removeEventListener("keydown", this.keyboardHandler);

      this.keyboardHandler = null;
    }
  }

  // Timer
  startTimer() {
    const timer = document.querySelector(".timer-value");

    this.timerInterval = setInterval(() => {
      this.timeRemaining--;

      timer.textContent = this.timeRemaining;

      if (this.timeRemaining <= TIMER_WARNING_THRESHOLD) {
        document.querySelector(".timer").classList.add("warning");

      }

      if (this.timeRemaining <= 0) {
        this.stopTimer();

        if (!this.answered) {
          this.handleTimeUp();
        }
      }
    }, 1000);
  }

  stopTimer() {
    clearInterval(this.timerInterval);
    this.timerInterval = null;
  }

  // Time Up
  handleTimeUp() {
    this.answered = true;

    this.removeEventListeners();

    const buttons = document.querySelectorAll(".answer-btn");

    buttons.forEach((button) => {
      if (button.dataset.answer === this.correctAnswer) {
        button.classList.add("correct");
      } else {
        button.classList.add("disabled");
      }
    });

    const message = document.createElement("div");

    message.className = "time-up-message";
    message.textContent = "TIME'S UP!";

    const scorePanel = document.querySelector(".score-panel");

    scorePanel.before(message);

    this.animateQuestion(ANIMATION_DURATION);
  }

  // Check Answer
  checkAnswer(button) {
    if (this.answered) {
      return;
    }

    this.answered = true;

    this.stopTimer();
    this.removeEventListeners();

    const selectedAnswer = button.dataset.answer;

    const correct =
      selectedAnswer.toLowerCase() === this.correctAnswer.toLowerCase();

    const buttons = document.querySelectorAll(".answer-btn");

    buttons.forEach((item) => {
      if (item !== button) {
        item.classList.add("disabled");
      }
    });

    if (correct) {
      button.classList.add("correct");

      this.quiz.incrementScore();

    } else {
      button.classList.add("wrong");


      this.highlightCorrectAnswer();
    }

    this.animateQuestion(ANIMATION_DURATION);
  }

  // Show Correct Answer
  highlightCorrectAnswer() {
    const buttons = document.querySelectorAll(".answer-btn");

    buttons.forEach((button) => {
      if (button.dataset.answer === this.correctAnswer) {
        button.classList.add("correct-reveal");
        button.classList.remove("disabled");
      }
    });
  }

  // Next Question
  getNextQuestion() {
    if (this.quiz.nextQuestion()) {
      const question = new Question(this.quiz, this.container, this.onQuizEnd);

      question.displayQuestion();
    } else {
      this.container.innerHTML = this.quiz.endQuiz();

      const restart = document.querySelector(".btn-restart");

      if (restart) {
        restart.addEventListener("click", () => {
          restart.classList.add("loading");

          restart.textContent = "Loading...";

          setTimeout(() => {
            this.onQuizEnd();
          }, 500);
        });
      }
    }
  }

  // Animation
  animateQuestion(duration) {
    setTimeout(() => {
      const card = this.container.querySelector(".question-card");

      if (card) {
        card.classList.add("exit");
      }

      setTimeout(() => {
        this.getNextQuestion();
      }, duration);
    }, QUESTION_TRANSITION_DELAY);
  }
}
