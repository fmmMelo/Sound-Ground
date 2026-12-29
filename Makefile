.PHONY: all bank test
all: bank
	python3 tools/panels.py

bank: build/bank
	@mkdir -p dist/SFX
	./build/bank

build/bank: tools/bank.cpp Bank.hpp Wav.hpp
	@mkdir -p build
	$(CXX) -std=c++11 -O2 -Wall -Wextra tools/bank.cpp -o $@

test: all
	node --test tests/hosts.cjs
	python3 tests/panel.py
