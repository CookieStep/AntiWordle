if(!answers) {
	var answers = ["wrong"];
	var ANSWERS = answers;
}

var solution = ANSWERS[Math.floor(Math.random() * ANSWERS.length)];

// var solution = 'sissy';

var GREEN = "green";
var YELLOW = "yellow";
var BLACK = "grey";

function verify(word) {
	var sol = solution.split("");
	var colors = [];

	function del(char) {
		var index = sol.indexOf(char);
		if(index != -1) {
			sol.splice(index, 1);
		}
	}

	for(let i = 0; i < 5; i++) {
		var char = word[i];
		if(solution[i] == char) {
			colors[i] = GREEN;
			del(char);
		}else{
			colors[i] = BLACK;
		}
	}
	for(let i = 0; i < 5; i++) {
		var char = word[i];
		if(colors[i] == BLACK && sol.includes(char)) {
			colors[i] = YELLOW;
			del(char);
		}
	}

	return colors;
}
function convertToRule(word, colors) {
	var blank = () => new Array(5).fill(" ");

	var green = blank();
	var yellow = {};
	var black = new Set;
	var limit = {};

	var count = {};
	function addCount(letter) {
		count[letter] ||= 0;
		count[letter] += 1;
	}

	for(let i = 0; i < 5; i++) {
		var char = word[i];
		if(colors[i] == GREEN) {
			green[i] = char;

			addCount(char);
		}
	}
	for(let i = 0; i < 5; i++) {
		var char = word[i];
		if(colors[i] == YELLOW) {
			yellow[char] ||= blank();
			yellow[char][i] = char;
			
			addCount(char);
		}
	}
	for(let i = 0; i < 5; i++) {
		var char = word[i];
		if(char != " " && colors[i] == BLACK) {
			if(count[char]) {
				if(yellow[char]) {
					yellow[char][i] = char;
				}
				
				limit[char] = count[char];
			}else{
				black.add(char);
			}
		}
	}

	delete count[" "];

	return {green, yellow, black, limit, count}
}
function wordToRule(word) {
	var colors = verify(word);
	return convertToRule(word, colors);
}
function combineRules(rule1, rule2) {
	var r1b = new Set(rule1.black);
	var r2b = new Set(rule2.black);
	rule1 = JSON.parse(JSON.stringify(rule1));
	rule2 = JSON.parse(JSON.stringify(rule2));

	rule1.black = r1b;
	rule2.black = r2b;
	
	var rule = {};
	rule.green = Wordle_XOR(rule1.green, rule2.green);

	rule.yellow = rule1.yellow;
	for(let char in rule2.yellow) {
		if(rule.yellow[char]) { //mix rules
			rule.yellow[char] = Wordle_XOR(rule1.yellow[char], rule2.yellow[char]);
		}else{
			rule.yellow[char] = rule2.yellow[char];
		}
	}
	
	rule.count = rule1.count;
	for(let char in rule2.count) {
		if(rule.count[char]) { //mix rules
			rule.count[char] = Math.max(rule1.count[char], rule2.count[char]);
		}else{
			rule.count[char] = rule2.count[char];
		}
	}

	rule.black = new Set([...rule1.black, ...rule2.black]);

	rule.limit = rule1.limit;
	for(let char in rule2.limit) {
		rule.limit[char] = rule2.limit[char];
	}

	return rule;
}
function ruleCheck(word, rule) {
	var console = {log() {}};

	if(!Wordle_Match(word, rule.green)) {
		console.log("green");
		return false;
	}
	for(let char in rule.yellow) {
		if(!Wordle_None(word, rule.yellow[char])) {
			console.log("yellow");
			return false;
		}
	}
	for(let char of rule.black) {
		if(word.includes(char)) {
			console.log("black");
			return false;
		}
	}

	var count = {};
	function addCount(letter) {
		count[letter] ||= 0;
		count[letter] += 1;
	}

	for(let char of word) {
		addCount(char);
	}

	for(let char in rule.count) {
		if((count[char] || 0) < rule.count[char]) {
			console.log("min");
			return false;
		}
	}

	for(let char in rule.limit) {
		if(count[char] != rule.limit[char]) {
			console.log("limit");
			return false;
		}
	}

	return true;
}

function Wordle_XOR(word1, word2) {
	var word = [];
	for(let i = 0; i < 5; i++) {
		if(word2[i] != " ") {
			word[i] = word2[i];
		}else{
			word[i] = word1[i];
		}
	}
	return word;
}
function Wordle_Same(word1, word2) {
	var word = [];
	for(let i = 0; i < 5; i++) {
		if(word1[i] == word2[i]) {
			word[i] = word1[i];
		}else{
			word[i] = " ";
		}
	}
	return word;
}
function Wordle_Match(word, rule) {
	for(let i = 0; i < 5; i++) {
		if(rule[i] != " " && word[i] != rule[i]) {
			return false;
		}
	}
	return true;
}
function Wordle_None(word, rule) {
	for(let i = 0; i < 5; i++) {
		if(rule[i] != " " && word[i] == rule[i]) {
			return false;
		}
	}
	return true;
}

var blank = " ";
var Blank = () => new Array(5).fill(blank);

var letters = "abcdefghijklmnopqrstuvwxyz ";
var current = Blank();

var cursor = 0;
var line = 0;


var guesses = [];
var guessdata = [];

onkeydown = (e) => {
	if(guesses.length == 6) return;
	
	var {key, code} = e;
	key = key.toLowerCase();
	if(letters.includes(key)) {
		cursorType(key);
		cursorMove(1);
	}
	switch(code) {
		case "Backspace":
			cursorMove(-1);
			cursorType();
		break;
		case "Enter":
			var word = current.join("");
			var index = guesses.push(word) - 1;

			current = Blank();

			var colors = verify(word);
			var rule = convertToRule(word, colors);

			var valid = ruleCheck(word, globalRule);
			var isword = answers.includes(word);

			guessdata[index] = {colors, rule, valid, isword};

			line += 1;
			cursor = 0;

			calculateGlobalRule();
		break;
		case "ArrowRight":
			cursorMove(1);
		break;
		case "ArrowLeft":
			cursorMove(-1);
		break;
		case "ShiftRight":
		case "ShiftLeft":
			if(guesses.length == 0) {
				HARD = !HARD;
				fixWordle();
			}
		break;
	}
}

var HARD = true;
function fixWordle() {
	if(HARD) {
		answers = ANSWERS;
	}else{
		answers = all_words;
	}
	drawBackground();
}

var BlankRule = () => convertToRule("", "");
var globalRule = BlankRule();

var my_rule;

function calculateGlobalRule() {
	globalRule = guessdata[0].rule || BlankRule();
	for(let i = 1; i < guessdata.length; i++) {
		globalRule = combineRules(globalRule, guessdata[i].rule);
	}
	drawBackground();
}

function cursorType(char=blank) {
	if(cursor == 5) cursor = 4;
	current[cursor] = char;
}
function cursorMove(x) {
	cursor += x;
	if(cursor < 0) cursor = 0;
	if(cursor > 5) cursor = 5;
}


function resizeDisplay() {
	canvas.width = innerWidth;
	canvas.height = innerHeight;
}
function drawBackground() {
	var all_poss = [];
	for(let word of answers) {
		if(ruleCheck(word, globalRule)) {
			all_poss.push(word);
		}
	}
	// all_poss.sort();
	ctx2.font = 15 + "px Verdana";
	var x = -20;
	var y = 25;
	var i = 0;
	var min = 2964;
	var wid = 80;
	var h = 40;

	var k = 0;
	if(all_poss.length == 0) all_poss = [""];
	while(all_poss.length < min) {
		all_poss.push(all_poss[k++]);
	}
	// ctx2.fillStyle = 'black';
	ctx2.clearRect(0, 0, canvas2.width, canvas2.height);
	
	// ctx2.strokeStyle = 'white';
	// ctx2.strokeRect(0, 0, canvas2.width, canvas2.height);
	
	// ctx2.fillStyle = 'red';
	// ctx2.fillRect(0, 0, 20, 20);

	ctx2.fillStyle = 'white';
	while(all_poss.length) {
		var word = all_poss.shift();

		ctx2.fillText(word, x + (100 - ctx2.measureText(word).width)/2, y);
		x += wid;

		if(x + (wid + 40) > canvas2.width) {
			i += 1;
			i %= 2;
			x = i * h;
			y += 40;
			x -= 20;
		}
	}
}

var canvas2 = document.createElement("canvas");
var ctx2 = canvas2.getContext("2d");

canvas2.width = 62 * 50 + 20;
canvas2.height = canvas2.width;

drawBackground();

var page_offset;

var scale = 62;
function display() {
	ctx.lineWidth = 1;

	ctx.fillStyle = 'black';
	ctx.fillRect(0, 0, innerWidth, innerHeight);

	var x = Math.PI * .25
	var w = canvas2.width - 80;
	var h = canvas2.height;

	var off = performance.now() / 10;

	off %= w;

	if(off > 2500) {
		off -= w;
	}
	
	page_offset = off;

	ctx.rotate(x);
	ctx.drawImage(canvas2, off-w, -h);
	ctx.drawImage(canvas2, off-w, 0);
	ctx.drawImage(canvas2, off, -h);
	ctx.drawImage(canvas2, off, 0);
	ctx.rotate(-x);

	ctx.fillStyle = 'black';
	ctx.fillRect(0, 0, innerWidth, 62 + 20);
	ctx.strokeStyle = 'white';
	ctx.strokeRect(0, 0, innerWidth, 62 + 20);
	
	var text = "Anti Wordle";
	ctx.font = scale + "px Verdana";
	ctx.fillStyle = 'white';
	var x = (innerWidth - ctx.measureText(text).width)/2;
	ctx.fillText(text, x, scale + 0);
	if(HARD) {
		ctx.font = "30px Verdana";

		var text = "(HARD)";
		ctx.fillStyle = 'white';
		var x = (innerWidth - ctx.measureText(text).width);
		ctx.fillText(text, x, scale - 10);
	}
	
	ctx.font = 50 + "px Verdana";


	var myRule = convertToRule(current.join(""), [GREEN, GREEN, GREEN, GREEN, GREEN]);

	myRule = combineRules(myRule, globalRule);

	my_rule = myRule;


	var poss = [];
	for(let word of answers) {
		if(ruleCheck(word, myRule)) {
			poss.push(word);
		}
	}
	
	// var all_poss = [];
	// for(let word of answers) {
	// 	if(ruleCheck(word, globalRule)) {
	// 		all_poss.push(word);
	// 	}
	// }
	
	var amount = poss.length;
	var text = amount + " possible word";
	if(amount != 1) text += "s";

	// ctx.font = scale + "px Verdana";
	// ctx.fillStyle = 'white';

	var wid = ctx.measureText(text).width;
	var x = (innerWidth - wid)/2;
	var y = scale + scale + 10;
	ctx.fillStyle = 'black';
	ctx.strokeRect(x-5, y - 50, wid+10, scale);
	ctx.fillRect(x-5, y - 50, wid+10, scale);
	ctx.fillStyle = 'white';
	ctx.fillText(text, x, y);


	var box = scale;
	var pad = 10;
	var unit = box + pad;
	var x = (innerWidth - (box * 5 + pad * 4))/2;
	var y = scale + scale + 30;


	var word = current.join("");
	
	var valid = ruleCheck(word, globalRule);
	var isword = answers.includes(word);

	if(current.includes(" ")) {
		isword = true;
		valid = true;
	}

	// var colors = verify(current.join(""));
	
	for(let j = 0; j < 6; j++) {
		for(let i = 0; i < 5; i++) {
			var xPos = x + unit * i;
			var yPos = y + unit * j;

			if(j == line) {
				// ctx.fillStyle = colors[i];
				// ctx.fillRect(xPos, yPos, box, box);
			}
			ctx.fillStyle = "black";
			if(guessdata[j]) {
				ctx.fillStyle = guessdata[j].colors[i];
			}
			ctx.fillRect(xPos, yPos, box, box);

			ctx.strokeStyle = 'white';
			if(j == line && i == cursor) {
				ctx.strokeStyle = 'purple';
			}
			ctx.strokeRect(xPos, yPos, box, box);

			var color = 'white';
			if(j == line) {
				if(!valid) {
					color = "purple";
				}
				if(!isword) {
					color = "red";
				}
			}
			if(guessdata[j]) {
				var data = guessdata[j];
				if(!data.valid) {
					color = "purple";
				}
				if(!data.isword) {
					color = "red";
				}
			}

			var char = grabLetter(i, j);
			if(char && char != " ") {
				char = char.toUpperCase();

				var tx = xPos + (box - ctx.measureText(char).width)/2;
				ctx.fillStyle = color;
				ctx.fillText(char, tx, yPos + 50);
			}
		}
	}
	
	var box = 40;
	var pad = 10;
	var unit2 = box + pad;
	
	ctx.font = 30 + "px Verdana";

	var y = scale + scale + 50 + unit * 6;

	var keyboard = [
		"qwertyuiop",
		"asdfghjkl",
		"zxcvbnm"
	];
	
	var SAME = poss[0];
	for(let word of poss) {
		SAME = Wordle_Same(SAME, word);
	}

	if(!SAME) SAME = [" ", " ", " ", " ", " "];

	for(let i = 0; i < 5; i++) {
		if(current[i] && current[i] != " ") {
			SAME[i] = " ";
		}
	}

	for(let j = 0; j < 3; j++) {
		var row = keyboard[j];
		var len = row.length;
		var x = (innerWidth - (box * len + pad * (len - 1)))/2;
		var yPos = y + unit2 * j;

		for(let i = 0; i < len; i++) {
			var xPos = x + unit2 * i;
			ctx.lineWidth = 2;
			ctx.strokeStyle = 'white';
			ctx.strokeRect(xPos, yPos, box, box);
			
			
			var char = row[i];
			
			ctx.fillStyle = "grey";

			var letterIsPossible = false;
			var letterInWords = false;
			for(let word of poss) {
				if(word.includes(char)) {
					letterInWords = true;
				}
				if(word[cursor] == char) {
					letterIsPossible = true;
					break;
				}
			}
			
			if(!letterInWords) {
				ctx.fillStyle = 'red';
			}
			if(globalRule.black.has(char)) {
				ctx.fillStyle = "#444";
			}
			if(char in globalRule.yellow) {
				ctx.fillStyle = "yellow";
			}
			if(SAME.includes(char)) {
				ctx.fillStyle = 'blue';
			}
			if(globalRule.green.includes(char)) {
				ctx.fillStyle = "green";
			}
			ctx.fillRect(xPos, yPos, box, box);

			char = char.toUpperCase();

			var tx = xPos + (box - ctx.measureText(char).width)/2;

			ctx.fillStyle = 'white';
			if(!letterIsPossible) {
				ctx.fillStyle = 'purple';
			}
			ctx.fillText(char, tx, yPos + 30);
		}
	}
}



function grabLetter(i, j) {
	if(guesses[j]) {
		return guesses[j][i];
	}
	if(j == line) {
		return current[i];
	}
}

var needsResize = true;
function frame() {
	if(needsResize) resizeDisplay();
	display();

	requestAnimationFrame(frame);
}


var canvas = document.createElement("canvas");
var ctx = canvas.getContext("2d", {alpha: false});

document.body.appendChild(canvas);

// document.body.appendChild(canvas2);

frame();