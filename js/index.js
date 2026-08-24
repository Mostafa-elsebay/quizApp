import Question from "./question.js";
import Quiz from "./quiz.js";
import {
  MIN_QUESTIONS,
  MAX_QUESTIONS,
  DEFAULT_DIFFICULTY,
} from "./constants.js";

const quizOptionsForm = document.getElementById("quizOptions");
const playerNameInput = document.getElementById("playerName");
const categoryInput = document.getElementById("categoryMenu");
const difficultyOptions = document.getElementById("difficultyOptions");
const questionsNumber = document.getElementById("questionsNumber");
const startQuizBtn = document.getElementById("startQuiz");
const questionsContainer = document.querySelector(".questions-container");

let currentQuiz = null;

// Loading
function showLoading() {
  questionsContainer.innerHTML = `
    <div class="loading-overlay">
      <div class="loading-spinner"></div>
      <p class="loading-text">Loading Questions...</p>
    </div>
  `;
}

function hideLoading() {
  const loading = document.querySelector(".loading-overlay");

  if (loading) {
    loading.remove();
  }
}

// Error
function showError(message) {
  questionsContainer.innerHTML = `
    <div class="game-card error-card">
      <h3>Oops! Something went wrong</h3>
      <p>${message}</p>
      <button class="btn-play retry-btn">
        Try Again
      </button>
    </div>
  `;

  const retryBtn = document.querySelector(".retry-btn");

  retryBtn.addEventListener("click", resetToStart);
}

// Validation
function validateForm() {
  const number = Number(questionsNumber.value);

  if (!number) {
    return {
      isValid: false,
      error: "Please enter the number of questions.",
    };
  }

  if (number < MIN_QUESTIONS) {
    return {
      isValid: false,
      error: `Minimum ${MIN_QUESTIONS} question required.`,
    };
  }

  if (number > MAX_QUESTIONS) {
    return {
      isValid: false,
      error: `Maximum ${MAX_QUESTIONS} questions allowed.`,
    };
  }

  return {
    isValid: true,
    error: null,
  };
}

// Form Error
function showFormError(message) {
  const oldError = document.querySelector(".form-error");

  if (oldError) {
    oldError.remove();
  }

  const error = document.createElement("div");

  error.className = "form-error";
  error.textContent = message;

  startQuizBtn.parentNode.insertBefore(error, startQuizBtn);

  setTimeout(function () {
    error.remove();
  }, 3000);
}

// Reset
function resetToStart() {
  questionsContainer.innerHTML = "";

  categoryInput.value = "";
  difficultyOptions.value = DEFAULT_DIFFICULTY;
  questionsNumber.value = "";

  quizOptionsForm.classList.remove("hidden");

  currentQuiz = null;
}

// Start Quiz
async function startQuiz() {
  const validation = validateForm();

  if (!validation.isValid) {
    showFormError(validation.error);
    return;
  }


  const playerName = playerNameInput.value.trim() || "Player";
  const category = categoryInput.value;
  const difficulty = difficultyOptions.value;
  const number = Number(questionsNumber.value);

  currentQuiz = new Quiz(category, difficulty, number, playerName);

  quizOptionsForm.classList.add("hidden");

  showLoading();

  try {
    await currentQuiz.getQuestions();

    hideLoading();

    if (currentQuiz.questions.length === 0) {
      throw new Error("No questions received from the API.");
    }

    const question = new Question(
      currentQuiz,
      questionsContainer,
      resetToStart,
    );

    question.displayQuestion();
  } catch (error) {
    hideLoading();

    showError(error.message || "Failed to load questions.");
  }
}

// Events
startQuizBtn.addEventListener("click", startQuiz);

questionsNumber.addEventListener("keydown", function (event) {
  if (event.key === "Enter") {
    event.preventDefault();
    startQuiz();
  }
});
