//---------------------------------------//
// Define parameters.
//---------------------------------------//

// Define bandit parameters.
const probs = [0.25, 0.40, 0.60, 0.75];

// Define response parameters.
const valid_responses = ['arrowleft', 'arrowright'];

// Define trial timings.
const choice_duration = 6000;
const feedback_duration = 450;
const outcome_duration = 1300;

// Define screen size parameters.
var min_width = 480;
var min_height = 295;

// Define quality assurance parameters.
var missed_threshold = 6;
var missed_responses = 0;

//---------------------------------------//
// Define stimuli.
//---------------------------------------//

// Define stimuli.
var stimuli = jsPsych.randomization.shuffle([
    './img/animals/bird-crane-shape.svg',
    './img/animals/deer-silhouette.svg',
    './img/animals/gecko-reptile-shape.svg',
    './img/animals/seahorse-silhouette.svg',
])
stimuli = stimuli.concat([
  './img/instructions.png',
  './img/animals/rabbit-shape.svg',
  './img/animals/horse-black-shape.svg',
]);

// Define colors.
var colors = jsPsych.randomization.shuffle(['#387da2','#993333','#b19e3c','#6e6e6e'])

//---------------------------------------//
// Define trials.
//---------------------------------------//

// Preallocate space.
var MRST = [];

// Iteratively construct trials.
var exposure = Array(16).fill(0);
var trial_no = 0;

// Iterate over (pseudo) blocks.
for (let i = 0; i < 1; i++) {

  // Define bandits
  var bandits = [...Array(4).keys()].map(j => i * 4 + j);

  // Iterate over trials.
  for (let j = 0; j < 15; j++) {

    // Randomize bandit orders.
    bandits = jsPsych.randomization.shuffle(bandits);

    // Iterate over bandits
    bandits.forEach((k) => {

      // RNG elements
      const points = Math.random() < probs[k % 4] ? 10 : 0;

      // Define screen check.
      const screen_check = {
        timeline: [{
          type: jsPsychScreenCheck,
          min_width: min_width,
          min_height: min_height
        }],
        conditional_function: function() {
          if (window.innerWidth >= min_width && window.innerHeight >= min_height) {
            return false;
          } else {
            return true;
          }
        }
      }

      // Define trial
      var trial = {
        type: jsPsychMrstTrial,
        stimulus: stimuli[k],
        color: colors[k],
        points: points,
        randomize: true,
        valid_responses: valid_responses,
        choice_duration: choice_duration,
        feedback_duration: feedback_duration,
        outcome_duration: outcome_duration,
        data: {
          phase: 'experiment',
          block: Math.floor(i / 2) + 1,
          trial: trial_no + 1,
          exposure: exposure[k]+1,
          bandit: k + 1,
          probability: probs[k % 4],
        },
        on_finish: function(data) {

          // Store number of browser interactions
          data.browser_interactions = jsPsych.data.getInteractionData().filter({trial: data.trial_index}).count();

          // Evaluate missing data
          if ( data.choice == null ) {

            // Set missing data to true.
            data.missing = true;

            // Increment counter. Check if experiment should end.
            missed_responses++;
            if (missed_responses >= missed_threshold) {
              jsPsych.abortExperiment();
            }

          } else {

            // Set missing data to false.
            data.missing = false;

          }

        }

      }

      // Define looping node.
      const trial_node = {
        timeline: [screen_check, trial],
        loop_function: function(data) {
          return data.values()[0].missing;
        }
      }

      // Append trial.
      MRST.push(trial_node);

      // Increment counters
      trial_no++;
      exposure[k]++;

    })

  }

}

//------------------------------------//
// Define transition screens.
//------------------------------------//

// Define ready screen.
var READY = {
  type: jsPsychMrstInstructions,
  pages: [
    {
      prompt: "<p>Get ready to begin the task demo.</p><p>Press next when you're ready to start.</p>",
    }
  ],
  show_clickable_nav: true,
  button_label_previous: "Prev",
  button_label_next: "Next",
}

// Helper to compute total points earned across completed experiment trials.
function getExperimentSummary() {
  const trials = jsPsych.data.get().filter({
    trial_type: 'mrst-trial',
    phase: 'experiment',
    missing: false
  }).values();

  const total_score = trials.reduce((sum, trial) => {
    return sum + (Number.isFinite(trial.outcome) ? trial.outcome : 0);
  }, 0);

  return {
    total_score: total_score,
    n_trials: trials.length
  };
}

// Define end screen displaying total score.
var END_SCREEN = {
  type: jsPsychHtmlKeyboardResponse,
  stimulus: function() {
    const { total_score, n_trials } = getExperimentSummary();
    const points_label = total_score === 1 ? 'point' : 'points';
    const trials_label = n_trials === 1 ? 'trial' : 'trials';

    return `
      <style>
        .jspsych-content-wrapper {
          background: #808080;
          background: linear-gradient(to top right, #989898, #606060) fixed;
        }
        .mrst-end-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
        }
        .mrst-end-card {
          width: min(650px, 90vw);
          padding: 40px 36px;
          background: white;
          border: 2px solid black;
          border-radius: 12px;
          box-shadow: 0 8px 12px 1px rgba(0, 0, 0, 0.2);
          box-sizing: border-box;
          text-align: center;
          color: #101010;
        }
        .mrst-end-title {
          margin: 0 0 10px 0;
          font-size: 28px;
          font-weight: 700;
        }
        .mrst-end-subtitle {
          margin: 0 0 28px 0;
          font-size: 18px;
          line-height: 1.4em;
          color: #444;
        }
        .mrst-score-panel {
          padding: 24px 20px;
          margin: 0 auto;
          background: #f5f5f5;
          border: 1px solid #d4d4d4;
          border-radius: 10px;
        }
        .mrst-score-label {
          margin: 0 0 8px 0;
          font-size: 16px;
          font-weight: 600;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: #555;
        }
        .mrst-total-score {
          margin: 0;
          font-family: 'Roboto', 'Open Sans', Arial, sans-serif;
          font-size: 72px;
          font-weight: 700;
          line-height: 1.1;
          color: #101010;
        }
        .mrst-score-unit {
          font-size: 28px;
          font-weight: 500;
          color: #444;
        }
        .mrst-trial-count {
          margin: 12px 0 0 0;
          font-size: 16px;
          color: #666;
        }
        .mrst-end-actions {
          margin-top: 20px;
        }
      </style>
      <div class="mrst-end-container">
        <div class="mrst-end-card">
          <h1 class="mrst-end-title">Task Complete</h1>
          <p class="mrst-end-subtitle">Thank you for completing the risk sensitivity task demo.</p>
          <div class="mrst-score-panel">
            <p class="mrst-score-label">Total Score</p>
            <p class="mrst-total-score">${total_score} <span class="mrst-score-unit">${points_label}</span></p>
            <p class="mrst-trial-count">Earned across ${n_trials} ${trials_label}</p>
          </div>
        </div>
        <div class="mrst-end-actions">
          <button id="mrst-view-data-btn" class="jspsych-btn" type="button">View Data</button>
        </div>
      </div>
    `;
  },
  choices: "NO_KEYS",
  on_load: function() {
    const viewDataBtn = document.getElementById('mrst-view-data-btn');
    if (viewDataBtn) {
      viewDataBtn.addEventListener('click', function() {
        jsPsych.getDisplayElement().innerHTML = '';
        jsPsych.finishTrial({});
      });
    }
  },
  on_finish: function(data) {
    const { total_score, n_trials } = getExperimentSummary();
    data.phase = 'end_screen';
    data.total_score = total_score;
    data.n_trials = n_trials;
  }
};
