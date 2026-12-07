# deploy.sh、smoke.sh、running-version.sh が読む共通の設定。
# スタックの名前は SAMPLE_API_STACK で変えられる（既定は sample-api）。
REGION=${AWS_REGION:-ap-northeast-1}
STACK=${SAMPLE_API_STACK:-sample-api}
export AWS_REGION=$REGION

stack_output() { # $1: スタック、$2: 出力の名前
  aws cloudformation describe-stacks --stack-name "$1" \
    --query "Stacks[0].Outputs[?OutputKey=='$2'].OutputValue" --output text
}
