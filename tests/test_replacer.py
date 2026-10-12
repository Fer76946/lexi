from lexi.engine import explain, rewrite


def test_baseline_case_and_word_boundaries():
    assert rewrite('Purchase assistance. PURCHASE! repurchase') == 'Buy help. BUY! repurchase'


def test_baseline_explanation():
    result = explain('assistance')
    assert result[0]['original'] == 'assistance'
    assert result[0]['replacement'] == 'help'
